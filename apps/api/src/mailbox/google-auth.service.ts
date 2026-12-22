import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { auth, gmail, type gmail_v1 } from '@googleapis/gmail';
import type { ConnectionState } from '@temp-inbox/shared';
import { ApiException } from '../common/api-exception.js';
import { APP_CONFIG, type AppConfig } from '../config.js';
import { readGoogleError } from './google-error.js';
import { sessionStorage } from './session-context.js';
import { deleteTokenFile, readTokenFile, type SavedToken, writeTokenFile } from './token-file.js';

const GMAIL_READ_ONLY = 'https://www.googleapis.com/auth/gmail.readonly';
// Without this, one dead connection (for example after the laptop slept) could block the inbox for minutes.
const GOOGLE_TIMEOUT_MS = 15_000;

// The client class that ships inside @googleapis/gmail. See section 5 of SPEC.md.
type GoogleClient = InstanceType<typeof auth.OAuth2>;

export type ConnectProblem = 'expired' | 'denied' | 'no_permission' | 'api_disabled' | 'failed';

interface Connection {
  client: GoogleClient;
  refreshToken: string;
  emailAddress: string;
}

@Injectable()
export class GoogleAuthService implements OnModuleInit {
  private connection: Connection | null = null;
  private needsReconnect = false;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async onModuleInit(): Promise<void> {
    if (this.config.IS_VERCEL) return;
    const saved = await readTokenFile();
    if (!saved) return;
    const client = this.createClient();
    client.setCredentials({ refresh_token: saved.refreshToken });
    this.connection = { client, ...saved };
  }

  get state(): ConnectionState {
    if (this.config.IS_VERCEL) {
      const store = sessionStorage.getStore();
      if (!store?.token) return 'not_connected';
      return store.needsReconnect ? 'reconnect_required' : 'connected';
    }
    if (!this.connection) return 'not_connected';
    return this.needsReconnect ? 'reconnect_required' : 'connected';
  }

  get emailAddress(): string | null {
    if (this.config.IS_VERCEL) {
      return sessionStorage.getStore()?.token?.emailAddress ?? null;
    }
    return this.connection?.emailAddress ?? null;
  }

  gmailClient(): gmail_v1.Gmail {
    if (this.config.IS_VERCEL) {
      const token = sessionStorage.getStore()?.token;
      if (!token) throw new ApiException(409, 'NOT_CONNECTED', 'Connect a Gmail account first.');
      const client = this.createClient();
      client.setCredentials({ refresh_token: token.refreshToken });
      return gmail({ version: 'v1', auth: client });
    }
    if (!this.connection) throw new ApiException(409, 'NOT_CONNECTED', 'Connect a Gmail account first.');
    return gmail({ version: 'v1', auth: this.connection.client });
  }

  markReconnectRequired(): void {
    if (this.config.IS_VERCEL) {
      const store = sessionStorage.getStore();
      if (store) store.needsReconnect = true;
      return;
    }
    this.needsReconnect = true;
  }

  /** Returns Google's permission page. Google sends `state` back together with its answer. */
  permissionPage(state: string, redirectUri?: string): string {
    return this.createClient(redirectUri).generateAuthUrl({
      access_type: 'offline',
      // Without this, Google only returns a refresh token the first time an account connects.
      prompt: 'consent',
      scope: [GMAIL_READ_ONLY],
      state,
    });
  }

  async disconnect(): Promise<void> {
    if (this.config.IS_VERCEL) {
      const store = sessionStorage.getStore();
      const token = store?.token;
      if (store) {
        store.token = null;
        store.needsReconnect = false;
      }
      if (token) {
        const client = this.createClient();
        await client.revokeToken(token.refreshToken).catch(() => undefined);
      }
      return;
    }

    const connection = this.connection;
    this.connection = null;
    this.needsReconnect = false;
    await deleteTokenFile();
    // Also remove the app's access at Google. If that fails, the token is still gone from this computer.
    await connection?.client.revokeToken(connection.refreshToken).catch(() => undefined);
  }

  /** Swaps Google's one-time code for a saved connection. Returns what went wrong, or null. */
  async connect(code: string | undefined, redirectUri?: string): Promise<ConnectProblem | null> {
    if (!code) return 'denied';
    try {
      const client = this.createClient(redirectUri);
      const { tokens } = await client.getToken(code);
      const granted = tokens.scope?.split(' ') ?? [];
      if (!granted.includes(GMAIL_READ_ONLY) || !tokens.refresh_token) return 'no_permission';

      client.setCredentials(tokens);
      const profile = await gmail({ version: 'v1', auth: client }).users.getProfile({ userId: 'me' });
      if (!profile.data.emailAddress) return 'failed';

      const saved: SavedToken = {
        refreshToken: tokens.refresh_token,
        emailAddress: profile.data.emailAddress.toLowerCase(),
      };

      if (this.config.IS_VERCEL) {
        const store = sessionStorage.getStore();
        if (store) {
          store.token = saved;
          store.needsReconnect = false;
        }
        return null;
      }

      await writeTokenFile(saved);
      this.connection = { client, ...saved };
      this.needsReconnect = false;
      return null;
    } catch (error) {
      return readGoogleError(error).reason === 'accessNotConfigured' ? 'api_disabled' : 'failed';
    }
  }

  private createClient(redirectUri?: string): GoogleClient {
    return new auth.OAuth2({
      clientId: this.config.GOOGLE_CLIENT_ID,
      clientSecret: this.config.GOOGLE_CLIENT_SECRET,
      redirectUri: redirectUri ?? `http://localhost:${this.config.PORT}/api/google/callback`,
      transporterOptions: { timeout: GOOGLE_TIMEOUT_MS },
    });
  }
}
