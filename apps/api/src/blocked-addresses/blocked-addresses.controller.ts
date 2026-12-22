import { Controller, Delete, Get, HttpCode, Inject, Param, Put } from '@nestjs/common';
import type { BlockedAddressesResponse } from '@temp-inbox/shared';
import { ApiException } from '../common/api-exception.js';
import { APP_CONFIG, type AppConfig } from '../config.js';
import { CloudflareService } from './cloudflare.service.js';

@Controller('blocked-addresses')
export class BlockedAddressesController {
  constructor(
    private readonly cloudflare: CloudflareService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get()
  async list(): Promise<BlockedAddressesResponse> {
    this.requireOwnDomain();
    return { addresses: await this.cloudflare.listBlocked() };
  }

  @Put(':address')
  @HttpCode(204)
  block(@Param('address') address: string): Promise<void> {
    return this.cloudflare.block(this.checkAddress(address));
  }

  @Delete(':address')
  @HttpCode(204)
  unblock(@Param('address') address: string): Promise<void> {
    return this.cloudflare.unblock(this.checkAddress(address));
  }

  private requireOwnDomain(): string {
    if (!this.config.OWN_DOMAIN) throw new ApiException(400, 'BAD_REQUEST', 'No own domain is set up in .env.');
    return this.config.OWN_DOMAIN;
  }

  private checkAddress(address: string): string {
    const domain = this.requireOwnDomain();
    const [name, host, ...rest] = address.toLowerCase().split('@');
    if (rest.length > 0 || host !== domain || !/^[a-z0-9-]+$/.test(name)) {
      throw new ApiException(400, 'BAD_REQUEST', `This is not an address on ${domain}.`);
    }
    return `${name}@${host}`;
  }
}
