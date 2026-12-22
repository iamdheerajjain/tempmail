import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import type { AppConfig } from '../config.js';
import { ApiException } from './api-exception.js';
import { LocalOnlyGuard, OpenedByGoogle } from './local-only.guard.js';

const config: AppConfig = {
  GOOGLE_CLIENT_ID: 'test-client-id',
  GOOGLE_CLIENT_SECRET: 'test-client-secret',
  PORT: 3000,
  OWN_DOMAIN: undefined,
  CLOUDFLARE_ZONE_ID: undefined,
  CLOUDFLARE_API_TOKEN: undefined,
  PUBLIC_URL: undefined,
  SESSION_SECRET: undefined,
  IS_VERCEL: false,
  ALLOWED_HOSTS: ['localhost:3000', 'localhost:5173'],
};

function createContext(headers: Record<string, string | undefined>, openedByGoogle = false): ExecutionContext {
  const handler = () => undefined;
  if (openedByGoogle) {
    OpenedByGoogle()(handler);
  }
  return {
    switchToHttp: () => ({
      getRequest: () => ({ headers }),
    }),
    getHandler: () => handler,
  } as unknown as ExecutionContext;
}

describe('LocalOnlyGuard', () => {
  const guard = new LocalOnlyGuard(config, new Reflector());

  it('allows the app own page on the API port', () => {
    const context = createContext({ host: 'localhost:3000', 'sec-fetch-site': 'same-origin' });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('allows the app own page on the web dev port', () => {
    const context = createContext({ host: 'localhost:5173', 'sec-fetch-site': 'same-origin' });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('allows direct requests without sec-fetch-site on allowed hosts', () => {
    const context = createContext({ host: 'localhost:3000' });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('rejects a foreign host', () => {
    const context = createContext({ host: 'evil.example', 'sec-fetch-site': 'none' });
    expect(() => guard.canActivate(context)).toThrowError(ApiException);
  });

  it('rejects another site (cross-site)', () => {
    const context = createContext({ host: 'localhost:3000', 'sec-fetch-site': 'cross-site' });
    expect(() => guard.canActivate(context)).toThrowError(ApiException);
  });

  it('rejects another app on localhost (same-site)', () => {
    const context = createContext({ host: 'localhost:3000', 'sec-fetch-site': 'same-site' });
    expect(() => guard.canActivate(context)).toThrowError(ApiException);
  });

  it('allows Google opening the callback route', () => {
    const context = createContext({ host: 'localhost:3000', 'sec-fetch-site': 'cross-site' }, true);
    expect(guard.canActivate(context)).toBe(true);
  });

  it('allows configured Vercel host', () => {
    const vercelGuard = new LocalOnlyGuard(
      {
        ...config,
        IS_VERCEL: true,
        PUBLIC_URL: 'https://temp-inbox.vercel.app',
        ALLOWED_HOSTS: ['localhost:3000', 'localhost:5173', 'temp-inbox.vercel.app'],
      },
      new Reflector(),
    );
    const context = createContext({ host: 'temp-inbox.vercel.app', 'sec-fetch-site': 'same-origin' });
    expect(vercelGuard.canActivate(context)).toBe(true);
  });
});
