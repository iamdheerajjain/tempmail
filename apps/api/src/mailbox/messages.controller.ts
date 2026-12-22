import { Controller, Get, Param } from '@nestjs/common';
import type { MessageDetail, MessagesResponse } from '@temp-inbox/shared';
import { MessagesService } from './messages.service.js';

@Controller('messages')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @Get()
  list(): Promise<MessagesResponse> {
    return this.messages.list();
  }

  @Get(':id')
  get(@Param('id') id: string): Promise<MessageDetail> {
    return this.messages.get(id);
  }
}
