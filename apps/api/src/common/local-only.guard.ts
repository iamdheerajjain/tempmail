import { type CanActivate, type ExecutionContext, Inject, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { APP_CONFIG, type AppConfig, resolveOrigin } from '../config.js';
import { ApiException } from './api-exception.js';

const OPENED_BY_GOOGLE = 'openedByGoogle';

/** Marks the one route that another site may open: Google sending the browser back. */
export const OpenedByGoogle = () => SetMetadata(OPENED_BY_GOOGLE, true);

/**
 * Only answers pages served by this app.
 * Checking Host stops DNS rebinding. Checking Sec-Fetch-Site stops every other site,
 * including other apps on localhost.
 */
@Injectable()
export class LocalOnlyGuard implements CanActivate {
  private readonly allowedHosts: Set<string>;
  private readonly message: string;

  constructor(
    @Inject(APP_CONFIG) config: AppConfig,
    private readonly reflector: Reflector,
  ) {
    this.allowedHosts = new Set(config.ALLOWED_HOSTS.map((host) => host.toLowerCase()));
    this.message = `This API only answers Temp Inbox itself. Open it at ${resolveOrigin(undefined, config)}.`;
  }

  canActivate(context: ExecutionContext): boolean {
    const { headers } = context.switchToHttp().getRequest<Request>();
    // The browser sets this header, and scripts cannot change it. Tools such as curl do not send it.
    const site = headers['sec-fetch-site'] ?? 'none';
    const isOwnPage = site === 'same-origin' || site === 'none';
    const isAllowed = isOwnPage || this.reflector.get<boolean>(OPENED_BY_GOOGLE, context.getHandler());
    const host = headers.host?.toLowerCase() ?? '';

    if (!isAllowed || !this.allowedHosts.has(host)) {
      throw new ApiException(403, 'FORBIDDEN', this.message);
    }
    return true;
  }
}
