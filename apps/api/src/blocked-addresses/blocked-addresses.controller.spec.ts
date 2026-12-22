import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../common/api-exception.js';
import type { AppConfig } from '../config.js';
import { BlockedAddressesController } from './blocked-addresses.controller.js';
import type { CloudflareService } from './cloudflare.service.js';

const baseConfig: AppConfig = {
  GOOGLE_CLIENT_ID: 'id',
  GOOGLE_CLIENT_SECRET: 'secret',
  PORT: 3000,
  OWN_DOMAIN: 'example.com',
  CLOUDFLARE_ZONE_ID: 'zone',
  CLOUDFLARE_API_TOKEN: 'token',
  PUBLIC_URL: undefined,
  SESSION_SECRET: undefined,
  IS_VERCEL: false,
  ALLOWED_HOSTS: ['localhost:3000', 'localhost:5173'],
};

describe('BlockedAddressesController', () => {
  it('rejects requests when OWN_DOMAIN is not configured', async () => {
    const cloudflare = { listBlocked: vi.fn() } as unknown as CloudflareService;
    const controller = new BlockedAddressesController(cloudflare, { ...baseConfig, OWN_DOMAIN: undefined });

    await expect(controller.list()).rejects.toBeInstanceOf(ApiException);
  });

  it('rejects addresses from other domains or with invalid local parts', async () => {
    const block = vi.fn();
    const cloudflare = { block } as unknown as CloudflareService;
    const controller = new BlockedAddressesController(cloudflare, baseConfig);

    await expect(async () => controller.block('shop@other.com')).rejects.toBeInstanceOf(ApiException);
    await expect(async () => controller.block('bad.name@example.com')).rejects.toBeInstanceOf(ApiException);
    expect(block).not.toHaveBeenCalled();
  });

  it('normalizes and forwards valid addresses to CloudflareService', async () => {
    const block = vi.fn().mockResolvedValue(undefined);
    const unblock = vi.fn().mockResolvedValue(undefined);
    const cloudflare = { block, unblock } as unknown as CloudflareService;
    const controller = new BlockedAddressesController(cloudflare, baseConfig);

    await controller.block('Shop-X7K2@EXAMPLE.COM');
    expect(block).toHaveBeenCalledWith('shop-x7k2@example.com');

    await controller.unblock('Shop-X7K2@EXAMPLE.COM');
    expect(unblock).toHaveBeenCalledWith('shop-x7k2@example.com');
  });
});
