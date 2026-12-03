import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { SyncPushDto } from './sync.dto.js';
import { SyncService } from './sync.service.js';

@Controller('sync')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Get()
  read() {
    return this.syncService.read();
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  push(@Body() dto: SyncPushDto) {
    return this.syncService.push(dto);
  }
}
