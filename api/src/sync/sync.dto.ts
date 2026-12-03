import {
  MAX_GROUP_NAME_LENGTH,
  MAX_GROUPS_PER_NOTE,
  MAX_NOTE_LENGTH,
} from '@flashnotes/core';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { MAX_SYNC_NOTES_PER_PUSH } from './sync.limits.js';

export class SyncNoteDto {
  @IsUUID(undefined, { message: 'id must be a UUID' })
  id!: string;

  @IsString()
  // A coarse upper bound: the effective cap is enforced on the rebuilt raw note
  // in normalizeSyncNote, where the trailing @group markers count too.
  @MaxLength(MAX_NOTE_LENGTH, {
    message: `content must be shorter than or equal to ${MAX_NOTE_LENGTH} characters`,
  })
  content!: string;

  @IsArray()
  @ArrayMaxSize(MAX_GROUPS_PER_NOTE, {
    message: `A note can reference at most ${MAX_GROUPS_PER_NOTE} groups`,
  })
  @IsString({ each: true })
  @MaxLength(MAX_GROUP_NAME_LENGTH, {
    each: true,
    message: `Group names can have at most ${MAX_GROUP_NAME_LENGTH} characters`,
  })
  groups!: string[];

  @IsISO8601({}, { message: 'createdAt must be an ISO 8601 date' })
  createdAt!: string;

  @IsISO8601({}, { message: 'updatedAt must be an ISO 8601 date' })
  updatedAt!: string;

  @IsOptional()
  @IsISO8601({}, { message: 'deletedAt must be an ISO 8601 date' })
  deletedAt?: string | null;
}

export class SyncPushDto {
  @IsArray()
  @ArrayMaxSize(MAX_SYNC_NOTES_PER_PUSH, {
    message: `A sync push can carry at most ${MAX_SYNC_NOTES_PER_PUSH} notes`,
  })
  @ValidateNested({ each: true })
  @Type(() => SyncNoteDto)
  notes!: SyncNoteDto[];
}
