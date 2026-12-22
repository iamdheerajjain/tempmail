import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { BlockedAddressesModule } from './blocked-addresses/blocked-addresses.module.js';
import { LocalOnlyGuard } from './common/local-only.guard.js';
import { RateLimitGuard } from './common/rate-limit.guard.js';
import { APP_CONFIG, loadConfig } from './config.js';
import { MailboxModule } from './mailbox/mailbox.module.js';

@Global()
@Module({
  providers: [{ provide: APP_CONFIG, useFactory: loadConfig }],
  exports: [APP_CONFIG],
})
class ConfigModule {}

@Module({
  imports: [ConfigModule, MailboxModule, BlockedAddressesModule],
  // Guards run in this order, so requests from other sites cannot use up the limit.
  providers: [
    { provide: APP_GUARD, useClass: LocalOnlyGuard },
    { provide: APP_GUARD, useClass: RateLimitGuard },
  ],
})
export class AppModule {}
