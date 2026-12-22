import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module.js';
import { ApiExceptionFilter } from './common/api-exception.filter.js';
import { createSecurityHeaders } from './common/security-headers.js';
import { APP_CONFIG, type AppConfig, WEB_BUILD_DIR } from './config.js';
import { sessionStorage } from './mailbox/session-context.js';
import { decryptTokenCookie, readCookieValue, SESSION_COOKIE } from './mailbox/token-cookie.js';

export async function createApp(): Promise<NestExpressApplication> {
  // No route takes a request body, so do not spend time or memory reading one.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  const config = app.get<AppConfig>(APP_CONFIG);

  // Keep these two first, so they also cover static files and errors.
  app.useSecurityHeaders(createSecurityHeaders(config.IS_VERCEL));
  app.enableCsrfProtection();
  // Never call app.enableCors(). While it is off, browsers do not let other sites read any response.

  if (config.IS_VERCEL && config.SESSION_SECRET) {
    const secret = config.SESSION_SECRET;
    app.use((request: Request, _response: Response, next: NextFunction) => {
      const rawCookie = readCookieValue(request.headers.cookie, SESSION_COOKIE);
      const token = decryptTokenCookie(rawCookie, secret);
      sessionStorage.run({ token, needsReconnect: false }, next);
    });
  }

  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ApiExceptionFilter());

  // Without this, the browser may keep emails in its cache on disk.
  app.disable('etag');
  app.use('/api', (_request: Request, response: Response, next: NextFunction) => {
    response.setHeader('Cache-Control', 'no-store');
    next();
  });

  if (!config.IS_VERCEL) {
    // Serves the built web app locally, so daily use needs only one process. Does nothing before `npm run build`.
    app.useStaticAssets(WEB_BUILD_DIR, {
      setHeaders: (response: Response, file: string) => {
        const isHashed = file.startsWith(join(WEB_BUILD_DIR, 'assets'));
        response.setHeader('Cache-Control', isHashed ? 'public, max-age=31536000, immutable' : 'no-cache');
      },
    });
  }

  return app;
}
