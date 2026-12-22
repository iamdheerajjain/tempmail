import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { z } from 'zod';

// Works from both apps/api/src and apps/api/dist, which sit at the same depth.
export const PROJECT_ROOT = resolve(import.meta.dirname, '../../..');
export const TOKEN_FILE = join(PROJECT_ROOT, '.data', 'google-token.json');
export const WEB_BUILD_DIR = join(PROJECT_ROOT, 'apps', 'web', 'dist');

export const WEB_DEV_PORT = 5173;
export const APP_CONFIG = Symbol('APP_CONFIG');

// An empty line such as "OWN_DOMAIN=" in .env means "not set".
const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const configSchema = z
  .object({
    GOOGLE_CLIENT_ID: z.string().trim().min(1),
    GOOGLE_CLIENT_SECRET: z.string().trim().min(1),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    OWN_DOMAIN: optionalText.transform((value) => value?.toLowerCase()),
    CLOUDFLARE_ZONE_ID: optionalText,
    CLOUDFLARE_API_TOKEN: optionalText,
    PUBLIC_URL: optionalText.transform((value) => value?.replace(/\/+$/, '')),
    SESSION_SECRET: optionalText,
  })
  .refine(
    (config) => {
      const values = [config.OWN_DOMAIN, config.CLOUDFLARE_ZONE_ID, config.CLOUDFLARE_API_TOKEN];
      return values.every(Boolean) || !values.some(Boolean);
    },
    { message: 'Set OWN_DOMAIN, CLOUDFLARE_ZONE_ID and CLOUDFLARE_API_TOKEN together, or leave all three empty.' },
  );

export interface AppConfig extends z.infer<typeof configSchema> {
  IS_VERCEL: boolean;
  ALLOWED_HOSTS: string[];
}

function collectAllowedHosts(port: number, publicUrl?: string): string[] {
  const hosts = new Set<string>([`localhost:${port}`, `localhost:${WEB_DEV_PORT}`]);
  const candidates = [
    publicUrl,
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ];

  for (const raw of candidates) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    try {
      const url = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`);
      hosts.add(url.host.toLowerCase());
    } catch {
      // Ignore malformed optional host values.
    }
  }

  return [...hosts];
}

export function resolveOrigin(host: string | undefined, config: AppConfig): string {
  const normalizedHost = host?.toLowerCase();
  if (normalizedHost === `localhost:${WEB_DEV_PORT}`) return `http://localhost:${WEB_DEV_PORT}`;
  if (normalizedHost === `localhost:${config.PORT}`) return `http://localhost:${config.PORT}`;
  if (normalizedHost && config.ALLOWED_HOSTS.includes(normalizedHost)) {
    return `https://${normalizedHost}`;
  }
  if (config.PUBLIC_URL) return config.PUBLIC_URL;
  if (config.IS_VERCEL) {
    const remoteHost = config.ALLOWED_HOSTS.find((item) => !item.startsWith('localhost:'));
    if (remoteHost) return `https://${remoteHost}`;
  }
  return `http://localhost:${config.PORT}`;
}

export function loadConfig(): AppConfig {
  const envFile = join(PROJECT_ROOT, '.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const result = configSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(`Fix the settings in .env:\n${z.prettifyError(result.error)}`);
  }

  const isVercel = process.env.VERCEL === '1';
  if (isVercel && (!result.data.SESSION_SECRET || result.data.SESSION_SECRET.length < 16)) {
    throw new Error('Set SESSION_SECRET in Vercel Environment Variables (at least 16 characters).');
  }

  return {
    ...result.data,
    IS_VERCEL: isVercel,
    ALLOWED_HOSTS: collectAllowedHosts(result.data.PORT, result.data.PUBLIC_URL),
  };
}
