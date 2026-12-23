import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import type { AppConfig } from '../config.js';
import type { GoogleAuthService } from './google-auth.service.js';
import { GoogleController } from './google.controller.js';
import type { MessagesService } from './messages.service.js';

const config: AppConfig = {
  GOOGLE_CLIENT_ID: 'client-id',
  GOOGLE_CLIENT_SECRET: 'client-secret',
  PORT: 7000,
  OWN_DOMAIN: undefined,
  CLOUDFLARE_ZONE_ID: undefined,
  CLOUDFLARE_API_TOKEN: undefined,
  PUBLIC_URL: undefined,
  SESSION_SECRET: undefined,
  IS_VERCEL: false,
  ALLOWED_HOSTS: ['localhost:7000', 'localhost:5174'],
};

function createMockResponse() {
  const response = {
    cookie: vi.fn().mockReturnThis(),
    clearCookie: vi.fn().mockReturnThis(),
    redirect: vi.fn().mockReturnThis(),
  };
  return response as unknown as Response & {
    cookie: ReturnType<typeof vi.fn>;
    clearCookie: ReturnType<typeof vi.fn>;
    redirect: ReturnType<typeof vi.fn>;
  };
}

function createMessages() {
  const clear = vi.fn();
  return { messages: { clear } as unknown as MessagesService, clear };
}

describe('GoogleController', () => {
  it('returns status from GoogleAuthService', () => {
    const google = { state: 'connected', emailAddress: 'temp@gmail.com' } as unknown as GoogleAuthService;
    const { messages } = createMessages();
    const controller = new GoogleController(google, messages, config);

    expect(controller.status()).toEqual({
      connection: 'connected',
      emailAddress: 'temp@gmail.com',
      ownDomain: null,
    });
  });

  it('sets state cookie and redirects to Google on connect', () => {
    const permissionPage = vi.fn((state: string) => `https://accounts.google.com/?state=${state}`);
    const google = { permissionPage } as unknown as GoogleAuthService;
    const { messages } = createMessages();
    const controller = new GoogleController(google, messages, config);
    const response = createMockResponse();

    controller.connect('localhost:5174', response);

    const expectedOrigin = Buffer.from('http://localhost:5174', 'utf8').toString('base64url');
    expect(response.cookie).toHaveBeenCalledWith(
      'temp_inbox_connect',
      expect.stringMatching(new RegExp(`\\.${expectedOrigin}$`)),
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/api/google' }),
    );
    expect(permissionPage).toHaveBeenCalledWith(
      expect.any(String),
      'http://localhost:5174/api/google/callback',
    );
    expect(response.redirect).toHaveBeenCalledWith(expect.stringContaining('https://accounts.google.com/?state='));
  });

  it('redirects with expired when callback state does not match cookie', async () => {
    const connect = vi.fn();
    const google = { connect } as unknown as GoogleAuthService;
    const { messages, clear } = createMessages();
    const controller = new GoogleController(google, messages, config);
    const response = createMockResponse();
    const devOrigin = Buffer.from('http://localhost:5174', 'utf8').toString('base64url');

    await controller.callback(response, `expected.${devOrigin}`, `x.${devOrigin}`, 'y');

    expect(connect).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
    expect(response.clearCookie).toHaveBeenCalled();
    expect(response.redirect).toHaveBeenCalledWith('http://localhost:5174/?connectProblem=expired');
  });

  it('connects, clears messages, and redirects back to the app origin when state matches', async () => {
    const connect = vi.fn().mockResolvedValue(null);
    const google = { connect } as unknown as GoogleAuthService;
    const { messages, clear } = createMessages();
    const controller = new GoogleController(google, messages, config);
    const response = createMockResponse();
    const apiOrigin = Buffer.from('http://localhost:7000', 'utf8').toString('base64url');

    await controller.callback(response, `abc.${apiOrigin}`, `abc.${apiOrigin}`, 'auth-code');

    expect(connect).toHaveBeenCalledWith('auth-code', 'http://localhost:7000/api/google/callback');
    expect(clear).toHaveBeenCalledOnce();
    expect(response.redirect).toHaveBeenCalledWith('http://localhost:7000/');
  });

  it('calls disconnect on GoogleAuthService and clears messages', async () => {
    const disconnect = vi.fn().mockResolvedValue(undefined);
    const google = { disconnect } as unknown as GoogleAuthService;
    const { messages, clear } = createMessages();
    const controller = new GoogleController(google, messages, config);

    await controller.disconnect();
    expect(disconnect).toHaveBeenCalledOnce();
    expect(clear).toHaveBeenCalledOnce();
  });
});
