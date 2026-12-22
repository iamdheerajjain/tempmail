import { randomBytes } from 'node:crypto';
import { Controller, Cookies, Get, Headers, HttpCode, Inject, Post, Query, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { StatusResponse } from '@temp-inbox/shared';
import type { CookieOptions, Response } from 'express';
import { OpenedByGoogle } from '../common/local-only.guard.js';
import { APP_CONFIG, type AppConfig, resolveOrigin } from '../config.js';
import { GoogleAuthService } from './google-auth.service.js';
import { MessagesService } from './messages.service.js';
import { sessionStorage } from './session-context.js';
import { encryptTokenCookie, SESSION_COOKIE } from './token-cookie.js';

const CONNECT_COOKIE = 'temp_inbox_connect';
const CONNECT_TIME_LIMIT_MS = 10 * 60 * 1000;
const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

@Controller()
export class GoogleController {
  constructor(
    private readonly google: GoogleAuthService,
    private readonly messages: MessagesService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get('status')
  status(): StatusResponse {
    return {
      connection: this.google.state,
      emailAddress: this.google.emailAddress,
      ownDomain: this.config.OWN_DOMAIN ?? null,
    };
  }

  @Get('google/connect')
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  connect(@Headers('host') host: string, @Res() response: Response): void {
    const origin = resolveOrigin(host, this.config);
    const encodedOrigin = Buffer.from(origin, 'utf8').toString('base64url');
    const state = `${randomBytes(32).toString('base64url')}.${encodedOrigin}`;
    const redirectUri = `${origin}/api/google/callback`;

    response
      .cookie(CONNECT_COOKIE, state, { ...this.connectCookieOptions(), maxAge: CONNECT_TIME_LIMIT_MS })
      .redirect(this.google.permissionPage(state, redirectUri));
  }

  @Get('google/callback')
  @OpenedByGoogle()
  async callback(
    @Res() response: Response,
    @Cookies(CONNECT_COOKIE) expectedState?: string,
    @Query('state') state?: string,
    @Query('code') code?: string,
  ): Promise<void> {
    const origin = this.resolveAllowedStateOrigin(state);
    const redirectUri = `${origin}/api/google/callback`;

    // The answer only counts if this browser asked for it in the last 10 minutes.
    const isExpected = state !== undefined && state === expectedState;
    const problem = isExpected ? await this.google.connect(code, redirectUri) : 'expired';
    // The emails in memory belong to the previous connection.
    if (!problem) this.messages.clear();

    if (!problem && this.config.IS_VERCEL && this.config.SESSION_SECRET) {
      const token = sessionStorage.getStore()?.token;
      if (token) {
        response.cookie(SESSION_COOKIE, encryptTokenCookie(token, this.config.SESSION_SECRET), {
          ...this.sessionCookieOptions(),
          maxAge: SESSION_MAX_AGE_MS,
        });
      }
    }

    response
      .clearCookie(CONNECT_COOKIE, this.connectCookieOptions())
      .redirect(`${origin}/${problem ? `?connectProblem=${problem}` : ''}`);
  }

  @Post('google/disconnect')
  @HttpCode(204)
  async disconnect(@Res({ passthrough: true }) response?: Response): Promise<void> {
    await this.google.disconnect();
    this.messages.clear();
    if (this.config.IS_VERCEL && response) {
      response.clearCookie(SESSION_COOKIE, this.sessionCookieOptions());
    }
  }

  private connectCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'lax',
      path: '/api/google',
      secure: this.config.IS_VERCEL,
    };
  }

  private sessionCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'lax',
      path: '/api',
      secure: this.config.IS_VERCEL,
    };
  }

  private resolveAllowedStateOrigin(state: string | undefined): string {
    const encoded = state?.split('.')[1];
    if (encoded) {
      try {
        const candidate = Buffer.from(encoded, 'base64url').toString('utf8');
        const parsed = new URL(candidate);
        if (this.config.ALLOWED_HOSTS.includes(parsed.host.toLowerCase())) {
          return parsed.origin;
        }
      } catch {
        // Fall through to default origin.
      }
    }
    return resolveOrigin(undefined, this.config);
  }
}
