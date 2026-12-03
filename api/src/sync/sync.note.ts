import {
  MAX_GROUPS_PER_NOTE,
  MAX_GROUP_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  extractGroups,
  normalizeGroupName,
  parseNote,
} from '@flashnotes/core';
import { BadRequestException } from '@nestjs/common';
import type { SyncNoteDto } from './sync.dto.js';
import type { SyncNote } from './sync.types.js';

const MARKER_IN_CONTENT = 'Sync note content must not include @group markers';
const GROUP_MISMATCH =
  'Sync note groups must match the trailing @group markers';
const NEEDS_TEXT = 'The note needs text besides the @group';

// The sync payload carries an already-parsed note, so the shared parser is fed
// a rebuilt raw note. That keeps one validation contract for both routes.
export function normalizeSyncNote(dto: SyncNoteDto): SyncNote {
  const createdAt = parseDate(dto.createdAt, 'createdAt');
  const updatedAt = parseDate(dto.updatedAt, 'updatedAt');
  const deletedAt =
    dto.deletedAt == null ? null : parseDate(dto.deletedAt, 'deletedAt');

  if (updatedAt.getTime() < createdAt.getTime()) {
    throw new BadRequestException('updatedAt cannot be before createdAt');
  }
  if (deletedAt !== null && deletedAt.getTime() < createdAt.getTime()) {
    throw new BadRequestException('deletedAt cannot be before createdAt');
  }

  const groups = normalizeGroups(dto.groups);
  const content = assertContent(dto.content, groups);

  return {
    id: dto.id,
    content,
    groups,
    createdAt,
    updatedAt,
    deletedAt,
  };
}

function parseDate(value: string, field: string): Date {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new BadRequestException(`${field} must be an ISO 8601 date`);
  }
  return date;
}

function normalizeGroups(groups: string[]): string[] {
  const normalized = [
    ...new Set(groups.map((group) => normalizeGroupName(group))),
  ].sort();

  if (normalized.length > MAX_GROUPS_PER_NOTE) {
    throw new BadRequestException(
      `A note can reference at most ${MAX_GROUPS_PER_NOTE} groups`,
    );
  }

  return normalized;
}

function assertContent(content: string, groups: string[]): string {
  if (extractGroups(content).length > 0) {
    throw new BadRequestException(MARKER_IN_CONTENT);
  }

  assertGroupNames(groups);

  if (groups.length === 0) {
    assertGrouplessContent(content);
    return content;
  }

  return assertParsedContent(content, groups);
}

function assertGroupNames(groups: string[]): void {
  if (groups.some((group) => group.length > MAX_GROUP_NAME_LENGTH)) {
    throw new BadRequestException(
      `Group names can have at most ${MAX_GROUP_NAME_LENGTH} characters`,
    );
  }

  // Feed each name back through the shared parser instead of duplicating its
  // character set: a name it cannot read is not a group the API may store.
  if (groups.some((group) => !isMarkerName(group))) {
    throw new BadRequestException(GROUP_MISMATCH);
  }
}

// A note that lost its last group never reaches the parser below, so the same
// limits are stated here.
function assertGrouplessContent(content: string): void {
  if (content.length > MAX_NOTE_LENGTH) {
    throw new BadRequestException(
      `content must be shorter than or equal to ${MAX_NOTE_LENGTH} characters`,
    );
  }
  if (content.trim().length === 0) {
    throw new BadRequestException(NEEDS_TEXT);
  }
}

function assertParsedContent(content: string, groups: string[]): string {
  // MAX_NOTE_LENGTH applies to the rebuilt raw note, trailing markers included
  // — the same unit the composer and the local store cap. A grouped note
  // therefore has MAX_NOTE_LENGTH minus its marker overhead for content.
  const raw = `${content} ${groups.map((group) => `@${group}`).join(' ')}`;
  const parsed = parseNote(raw);

  if (!parsed.ok) {
    throw new BadRequestException(parsed.message);
  }
  if (!sameGroups(parsed.groupNames, groups)) {
    throw new BadRequestException(GROUP_MISMATCH);
  }
  // parseNote returns the stripped/trimmed body, so storing it canonicalizes
  // leading, trailing and per-line trailing whitespace instead of rejecting it.
  return parsed.content;
}

function isMarkerName(name: string): boolean {
  const parsed = parseNote(`x @${name}`);
  return (
    parsed.ok &&
    parsed.content === 'x' &&
    parsed.groupNames.length === 1 &&
    parsed.groupNames[0] === name
  );
}

function sameGroups(left: string[], right: string[]): boolean {
  const leftSorted = [...new Set(left)].sort();
  return (
    leftSorted.length === right.length &&
    leftSorted.every((group, index) => group === right[index])
  );
}
