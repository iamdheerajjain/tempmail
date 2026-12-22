# Temp Inbox

A fast, privacy-first temporary Gmail inbox and disposable address generator. Turn a dedicated Gmail account (and optionally your own domain via Cloudflare Email Routing) into a clean verification-code and throwaway-address relay—running locally on your machine or deployed to Vercel.

---

## Features

- **Disposable Address Generation**
  - **Dots** (`j.doe@gmail.com`): Uses Gmail's dot-insensitivity for sites that reject `+` aliases.
  - **Tag** (`johndoe+netflix@gmail.com`): Creates labeled `+tag` aliases with a short random suffix.
  - **Own Domain** (`netflix-a1b2@yourdomain.com`): Optional custom-domain aliases via Cloudflare Email Routing, with automatic blocking when an address expires.
- **Automatic OTP & Link Extraction**
  - Extracts verification codes (`Copy code` chip) and primary verification/confirmation links directly in the inbox list and message view.
- **Grouped & Searchable Inbox**
  - Filters messages by **All mail**, **Other mail**, or any generated address, with debounced search across sender, subject, snippet, code, and address labels.
  - Tracks address expiry (`1 hour`, `1 day`, `7 days`, `Never`) in browser `localStorage` and shows unread counts in the page title while the tab is hidden.
- **Safe Email Rendering**
  - Renders HTML emails inside a sandboxed `<iframe>` (`sandbox="allow-popups allow-popups-to-escape-sandbox"`—no scripts, no same-origin access) with external images blocked by default and a one-click plain-text toggle.
- **Dual Deployment Modes**
  - **Local-first**: Single-process NestJS server bound to `127.0.0.1` with refresh tokens stored in `.data/google-token.json`.
  - **Vercel**: Full-stack deployment (static React frontend + serverless NestJS API) using an AES-256-GCM encrypted `HttpOnly` session cookie.

---

## Security & Architecture

| Layer | Protection |
| --- | --- |
| **OAuth Scope** | Requests `gmail.readonly` only—cannot send, delete, or modify mail. |
| **Host & Origin Guard** | `LocalOnlyGuard` enforces allowed `Host` headers and `Sec-Fetch-Site` checks; CORS is disabled. |
| **Token Storage** | Local: `.data/google-token.json` (`0600`). Vercel: AES-256-GCM encrypted `HttpOnly`, `Secure`, `SameSite=Lax` cookie. |
| **HTML Isolation** | Email HTML is sanitized and rendered in a sandboxed `<iframe>` without `allow-scripts` or `allow-same-origin`. |
| **No Caching of Mail** | API responses send `Cache-Control: no-store` with `etag` disabled. |
| **Bundle Budget** | First-load web bundle is verified at build time to stay under `130 KB` gzipped. |

---

## Tech Stack

- **Frontend (`apps/web`)**: React 19, Vite 8, Tailwind CSS v4, TanStack React Query
- **Backend (`apps/api`)**: NestJS 12 (Express), `@googleapis/gmail`, `html-to-text`, Zod
- **Shared (`packages/shared`)**: TypeScript API contract types
- **Tooling**: Vitest, TypeScript, `oxlint`

---

## Prerequisites

1. **Node.js** 24 or 26 LTS (`>= 22.12`).
2. **A dedicated Gmail account** created specifically for Temp Inbox (12+ characters in the username, 2-Step Verification enabled). Do not use your primary personal or work Gmail.
3. **A Google Cloud OAuth 2.0 Client**:
   - Create a project in [Google Cloud Console](https://console.cloud.google.com/) using that dedicated Gmail account.
   - Enable the **Gmail API**.
   - Configure the OAuth consent screen (External / Testing mode, or Internal/Personal mode with your temp Gmail added as a test user).
   - Create an **OAuth client ID** of type **Web application** and add Authorized redirect URI:
     - Local: `http://localhost:3000/api/google/callback`
     - Vercel (if deploying): `https://<your-project>.vercel.app/api/google/callback`

---

## Local Setup & Usage

1. **Install dependencies**
   ```sh
   npm ci --legacy-peer-deps
   ```
   *(On Windows PowerShell, use `npm.cmd` if `npm.ps1` is blocked by execution policy.)*

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your Google credentials:
   ```env
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret
   PORT=3000
   ```
   Never commit `.env` or `.data/`.

3. **Run in production mode (single process)**
   ```sh
   npm run build
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Run in development mode (hot reload)**
   ```sh
   npm run dev
   ```
   - Web UI: [http://localhost:5173](http://localhost:5173)
   - API: [http://localhost:3000](http://localhost:3000)

---

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Yes | Google Cloud OAuth 2.0 client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | Google Cloud OAuth 2.0 client secret |
| `PORT` | No | Local API port (defaults to `3000`) |
| `SESSION_SECRET` | Vercel only | Random string (16+ chars) used to encrypt session cookies on Vercel |
| `PUBLIC_URL` | Optional | Canonical deployment URL (e.g. `https://your-app.vercel.app`) |
| `OWN_DOMAIN` | Optional | Custom domain for Cloudflare Email Routing aliases |
| `CLOUDFLARE_ZONE_ID` | Optional* | Cloudflare Zone ID for `OWN_DOMAIN` |
| `CLOUDFLARE_API_TOKEN` | Optional* | Cloudflare API token with Email Routing Rules edit permission |

*\*`OWN_DOMAIN`, `CLOUDFLARE_ZONE_ID`, and `CLOUDFLARE_API_TOKEN` must all be set together or all left empty.*

---

## Optional: Own Domain via Cloudflare Email Routing

To generate `@yourdomain.com` aliases and automatically block expired ones:

1. Enable **Cloudflare Email Routing** on your domain and set the **Catch-all** rule to forward to your dedicated temp Gmail address.
2. Create a Cloudflare API token with **Zone → Email Routing Rules → Edit** permission.
3. Set `OWN_DOMAIN`, `CLOUDFLARE_ZONE_ID`, and `CLOUDFLARE_API_TOKEN` in `.env` (or Vercel Environment Variables).

Expired own-domain addresses are automatically blocked via Cloudflare rules and can be re-enabled at any time with **Use again**.

---

## Deploying to Vercel (Frontend + Backend)

Temp Inbox includes [vercel.json](vercel.json) and a serverless entrypoint in [api/index.ts](api/index.ts) to host both the React frontend and NestJS API in a single Vercel project:

1. Push the repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in Vercel (build settings are picked up automatically from `vercel.json`).
3. Add Environment Variables in **Project Settings → Environment Variables**:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `SESSION_SECRET` (generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - *(Optional)* `PUBLIC_URL` (`https://<your-project>.vercel.app`) and Cloudflare variables if using `OWN_DOMAIN`
4. **Enable Vercel Deployment Protection**: Under **Project Settings → Deployment Protection**, enable **Vercel Authentication** so only you can access your deployed inbox.
5. Add `https://<your-project>.vercel.app/api/google/callback` to **Authorized redirect URIs** in Google Cloud Console.
6. Deploy, open your Vercel URL, and click **Connect Gmail**.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start API (`3000`) and Vite dev server (`5173`) concurrently |
| `npm run build` | Build web app, verify bundle size (`<= 130 KB` gzipped), and build API |
| `npm start` | Start the built NestJS server serving the built web app |
| `npm run typecheck` | Run TypeScript typechecking across `apps/api` and `apps/web` |
| `npm run lint` | Run `oxlint` across `apps/api` and `apps/web` |
| `npm test` | Run Vitest suites across `apps/api` and `apps/web` |

---

## Troubleshooting

- **`redirect_uri_mismatch`**: Confirm the Authorized redirect URI in Google Cloud Console matches the exact URL (`http://localhost:3000/api/google/callback` locally, or `https://<your-app>.vercel.app/api/google/callback` on Vercel).
- **`This API only answers Temp Inbox itself`**: Open the app via `http://localhost:3000` (or `http://localhost:5173` in dev), not `127.0.0.1`.
- **Waiting for mail indefinitely**: Verify the sender didn't strip `+tag` aliases (check **Other mail**), or check Gmail's Spam folder (surfaced automatically with a `Spam` badge).
- **`invalid_client`**: Double-check `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then restart the server.

---

## License

Licensed under the [MIT License](LICENSE).
