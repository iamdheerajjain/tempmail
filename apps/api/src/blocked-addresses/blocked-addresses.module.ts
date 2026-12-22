import { Module } from '@nestjs/common';
import { BlockedAddressesController } from './blocked-addresses.controller.js';
import { CloudflareService } from './cloudflare.service.js';

@Module({
  controllers: [BlockedAddressesController],
  providers: [CloudflareService],
})
export class BlockedAddressesModule {}
