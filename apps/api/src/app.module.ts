import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { BlockedAddressesModule } from './blocked-addresses/blocked-addresses.module.js';
import { LocalOnlyGuard } from './common/local-only.guard.js';
import { APP_CONFIG, loadConfig } from './config.js';
import { MailboxModule } from './mailbox/mailbox.module.js';

@Global()
@Module({
  providers: [{ provide: APP_CONFIG, useFactory: loadConfig }],
  exports: [APP_CONFIG],
})
class ConfigModule {}

@Module({
  imports: [
    ConfigModule,
    MailboxModule,
    BlockedAddressesModule,
    // Counted per route. An open tab asks for mail 12 times a minute, so this only stops runaway code.
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 120 }],
      errorMessage: 'Too many requests. Wait a minute and try again.',
    }),
  ],
  // Guards run in this order, so requests from other sites cannot use up the limit.
  providers: [
    { provide: APP_GUARD, useClass: LocalOnlyGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
