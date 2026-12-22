import { Module } from '@nestjs/common';
import { GoogleAuthService } from './google-auth.service.js';
import { GoogleController } from './google.controller.js';
import { MessagesController } from './messages.controller.js';
import { MessagesService } from './messages.service.js';

@Module({
  controllers: [GoogleController, MessagesController],
  providers: [GoogleAuthService, MessagesService],
})
export class MailboxModule {}
