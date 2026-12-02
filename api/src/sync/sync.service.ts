import type { User } from '@flashnotes/core';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import type { SyncPushDto } from './sync.dto.js';
import { normalizeSyncNote } from './sync.note.js';
import type { SyncState } from './sync.types.js';
import { SyncRepository } from './sync.repository.js';

@Injectable()
export class SyncService {
  constructor(
    private readonly repository: SyncRepository,
    private readonly authContext: AuthenticationContext,
  ) {}

  read(): Promise<SyncState> {
    return this.repository.read(this.syncableUser().id);
  }

  push(dto: SyncPushDto): Promise<SyncState> {
    const user = this.syncableUser();
    const incoming = dto.notes.map(normalizeSyncNote);
    assertUniqueIds(incoming.map(({ id }) => id));

    return this.repository.push(user.id, incoming);
  }

  private syncableUser(): User {
    const user = this.authContext.requireUser();
    if (user.isDemo) {
      throw new ForbiddenException('Demo accounts do not sync');
    }
    return user;
  }
}

function assertUniqueIds(ids: string[]): void {
  if (new Set(ids).size !== ids.length) {
    throw new BadRequestException('Duplicate note id in sync payload');
  }
}
