import { MAX_NOTE_LENGTH } from '@flashnotes/core';
import { BadRequestException } from '@nestjs/common';
import type { SyncNoteDto } from './sync.dto.js';
import { normalizeSyncNote } from './sync.note.js';

function dto(overrides: Partial<SyncNoteDto> = {}): SyncNoteDto {
  return {
    id: '01900000-0000-7000-8000-000000000001',
    content: 'buy coffee',
    groups: ['home'],
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
    ...overrides,
  };
}

function messageOf(run: () => unknown): string {
  try {
    run();
  } catch (cause) {
    if (cause instanceof BadRequestException) {
      return cause.message;
    }
    throw cause;
  }
  throw new Error('Expected a BadRequestException');
}

describe('normalizeSyncNote groups', () => {
  it('lowercases, dedupes and sorts group names', () => {
    const note = normalizeSyncNote(
      dto({ groups: ['Work', 'home', 'HOME', 'work'] }),
    );

    expect(note.groups).toEqual(['home', 'work']);
  });

  it('normalizes group names to NFC', () => {
    const note = normalizeSyncNote(
      dto({ groups: ['cafe\u0301', 'caf\u00e9'] }),
    );

    expect(note.groups).toEqual(['caf\u00e9']);
  });

  it('accepts a group name whose lowercase form carries a combining mark', () => {
    const note = normalizeSyncNote(dto({ groups: ['\u0130stanbul'] }));

    expect(note.groups).toEqual(['i\u0307stanbul']);
  });

  it('accepts a note with no groups after its last group was deleted', () => {
    const note = normalizeSyncNote(dto({ content: 'orphan', groups: [] }));

    expect(note.groups).toEqual([]);
    expect(note.content).toBe('orphan');
  });

  it('rejects a note that references more than 32 groups', () => {
    const groups = Array.from({ length: 33 }, (_, index) => `group-${index}`);

    const message = messageOf(() => normalizeSyncNote(dto({ groups })));

    expect(message).toBe('A note can reference at most 32 groups');
  });

  it('rejects a group name longer than 72 characters', () => {
    const message = messageOf(() =>
      normalizeSyncNote(dto({ groups: ['g'.repeat(73)] })),
    );

    expect(message).toBe('Group names can have at most 72 characters');
  });
});

describe('normalizeSyncNote timestamps', () => {
  it('parses the ISO timestamps into dates', () => {
    const note = normalizeSyncNote(dto());

    expect(note.createdAt).toEqual(new Date('2026-01-01T10:00:00.000Z'));
    expect(note.updatedAt).toEqual(new Date('2026-01-01T10:00:00.000Z'));
    expect(note.deletedAt).toBeNull();
  });

  it('keeps a tombstone', () => {
    const note = normalizeSyncNote(
      dto({
        updatedAt: '2026-01-01T12:00:00.000Z',
        deletedAt: '2026-01-01T12:00:00.000Z',
      }),
    );

    expect(note.deletedAt).toEqual(new Date('2026-01-01T12:00:00.000Z'));
  });

  it('rejects an update that predates its creation', () => {
    const message = messageOf(() =>
      normalizeSyncNote(
        dto({
          createdAt: '2026-01-02T10:00:00.000Z',
          updatedAt: '2026-01-01T10:00:00.000Z',
        }),
      ),
    );

    expect(message).toBe('updatedAt cannot be before createdAt');
  });

  it('rejects a tombstone that predates its creation', () => {
    const message = messageOf(() =>
      normalizeSyncNote(
        dto({
          createdAt: '2026-01-02T10:00:00.000Z',
          updatedAt: '2026-01-02T10:00:00.000Z',
          deletedAt: '2026-01-01T10:00:00.000Z',
        }),
      ),
    );

    expect(message).toBe('deletedAt cannot be before createdAt');
  });
});

describe('normalizeSyncNote content', () => {
  it('accepts a grouped note whose rebuilt raw note is at the length limit', () => {
    const content = 'a'.repeat(MAX_NOTE_LENGTH - ' @home'.length);

    const note = normalizeSyncNote(dto({ content, groups: ['home'] }));

    expect(note.content).toBe(content);
  });

  it('counts the trailing @group markers against the length limit', () => {
    const message = messageOf(() =>
      normalizeSyncNote(
        dto({ content: 'a'.repeat(MAX_NOTE_LENGTH), groups: ['home'] }),
      ),
    );

    expect(message).toBe(
      `content must be shorter than or equal to ${MAX_NOTE_LENGTH} characters`,
    );
  });

  it('trims whitespace from grouped content and stores the normalized form', () => {
    const note = normalizeSyncNote(dto({ content: ' buy coffee  \nmore  ' }));

    expect(note.content).toBe('buy coffee\nmore');
  });

  it('rejects a content string that still carries a marker', () => {
    const message = messageOf(() =>
      normalizeSyncNote(dto({ content: 'buy coffee @home' })),
    );

    expect(message).toBe('Sync note content must not include @group markers');
  });

  it('rejects a marker in a note that declares no groups', () => {
    const message = messageOf(() =>
      normalizeSyncNote(dto({ content: 'buy coffee @home', groups: [] })),
    );

    expect(message).toBe('Sync note content must not include @group markers');
  });

  it('rejects a group name the marker parser cannot read back', () => {
    const message = messageOf(() =>
      normalizeSyncNote(dto({ groups: ['home work'] })),
    );

    expect(message).toBe(
      'Sync note groups must match the trailing @group markers',
    );
  });

  it('rejects content with no text besides the groups', () => {
    const message = messageOf(() => normalizeSyncNote(dto({ content: '' })));

    expect(message).toBe('The note needs text besides the @group');
  });

  it('rejects a group-less note with no text', () => {
    const message = messageOf(() =>
      normalizeSyncNote(dto({ content: '   ', groups: [] })),
    );

    expect(message).toBe('The note needs text besides the @group');
  });
});
