import { type CanActivate, type ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ApiException } from './api-exception.js';

const RATE_LIMIT_KEY = 'rateLimit';
const DEFAULT_LIMIT = 120;
const DEFAULT_TTL_MS = 60_000;

interface RateLimitConfig {
  limit: number;
  ttlMs: number;
}

/** Overrides the default per-route rate limit. */
export const RateLimit = (limit: number, ttlMs = DEFAULT_TTL_MS) =>
  SetMetadata(RATE_LIMIT_KEY, { limit, ttlMs } satisfies RateLimitConfig);

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const config = this.reflector.get<RateLimitConfig | undefined>(RATE_LIMIT_KEY, context.getHandler());
    const limit = config?.limit ?? DEFAULT_LIMIT;
    const ttlMs = config?.ttlMs ?? DEFAULT_TTL_MS;

    const request = context.switchToHttp().getRequest<Request>();
    const key = `${request.ip ?? 'local'}:${context.getClass().name}:${context.getHandler().name}`;
    const now = Date.now();
    const cutoff = now - ttlMs;

    const recent = (this.hits.get(key) ?? []).filter((ts) => ts > cutoff);
    if (recent.length >= limit) {
      throw new ApiException(429, 'TOO_MANY_REQUESTS', 'Too many requests. Wait a minute and try again.');
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }
}
