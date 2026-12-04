// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import { migrate, sqliteDatabase, type LocalDatabase } from './database';
import { createNote, deleteNote, listNotes, updateNote } from './notes-db';
import { applyServerNotes, readAllNotes, readSyncNote } from './sync-db';
import type { SyncNote } from './protocol';

let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
let raw: InstanceType<typeof sqlite3.oo1.DB>;
let db: LocalDatabase;

beforeEach(async () => {
  sqlite3 ??= await sqlite3InitModule();
  raw = new sqlite3.oo1.DB(':memory:');
  db = sqliteDatabase(raw);
  migrate(db);
});

afterEach(() => {
  raw.close();
});

function serverNote(overrides: Partial<SyncNote> = {}): SyncNote {
  return {
    id: 'note-1',
    content: 'buy coffee',
    groups: ['home'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    ...overrides,
  };
}

describe('readAllNotes', () => {
  it('returns live and deleted notes with their group names', () => {
    vi.useFakeTimers();
    vi.setSystemTime('2026-01-01T00:00:00.000Z');
    try {
      const live = createNote(db, 'buy coffee @home');
      const doomed = createNote(db, 'send report @work');
      deleteNote(db, doomed.id);

      const all = readAllNotes(db);
      expect(all).toHaveLength(2);
      expect(all.find((note) => note.id === live.id)).toEqual({
        ...live,
        groups: ['home'],
        deletedAt: null,
      });
      expect(all.find((note) => note.id === doomed.id)).toEqual({
        id: doomed.id,
        content: 'send report',
        groups: [],
        createdAt: doomed.createdAt,
        updatedAt: doomed.updatedAt,
        deletedAt: doomed.updatedAt,
      });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('applyServerNotes', () => {
  it('stores a server note the local database has never seen', () => {
    applyServerNotes(db, [serverNote()]);

    const [note] = listNotes(db, 'home');
    expect(note).toMatchObject({
      id: 'note-1',
      content: 'buy coffee',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    expect(note!.groups.map((group) => group.name)).toEqual(['home']);
  });

  it('keeps a locally newer note over an older server copy', () => {
    createNote(db, 'local version @home');
    const [local] = listNotes(db, 'home');
    const localUpdatedAt = local!.updatedAt;

    applyServerNotes(db, [
      serverNote({
        id: local!.id,
        content: 'stale server version',
        updatedAt: '2020-01-01T00:00:00.000Z',
      }),
    ]);

    expect(listNotes(db, 'home')[0]!.content).toBe('local version');
    expect(listNotes(db, 'home')[0]!.updatedAt).toBe(localUpdatedAt);
  });

  it('applies the server note on an equal timestamp per the server tie-break', () => {
    createNote(db, 'local version @home');
    const [local] = listNotes(db, 'home');

    // The server resolved this tie (tombstone, then canonical text);
    // 'server tie-break' is lexicographically greater than 'local version',
    // so the returned server copy is the winner.
    applyServerNotes(db, [
      serverNote({
        id: local!.id,
        content: 'server tie-break',
        createdAt: local!.createdAt,
        updatedAt: local!.updatedAt,
      }),
    ]);

    expect(listNotes(db, 'home')[0]!.content).toBe('server tie-break');
  });
});

describe('applyServerNotes with tombstones', () => {
  it('applies a tombstone and hides the note from the listings', () => {
    const note = createNote(db, 'buy coffee @home');
    updateNote(db, note.id, 'buy tea @home');

    applyServerNotes(db, [
      serverNote({
        id: note.id,
        content: 'buy tea',
        createdAt: note.createdAt,
        updatedAt: '2099-02-01T00:00:00.000Z',
        deletedAt: '2099-02-01T00:00:00.000Z',
      }),
    ]);

    expect(listNotes(db, 'home')).toEqual([]);
    const [tombstone] = readAllNotes(db).filter(
      (entry) => entry.id === note.id,
    );
    expect(tombstone!.deletedAt).toBe('2099-02-01T00:00:00.000Z');
  });

  it('revives a local tombstone when the server has a newer live copy', () => {
    const note = createNote(db, 'buy coffee @home');
    deleteNote(db, note.id);

    applyServerNotes(db, [
      serverNote({
        id: note.id,
        content: 'revived on the other device',
        createdAt: note.createdAt,
        updatedAt: '2099-02-01T00:00:00.000Z',
      }),
    ]);

    expect(listNotes(db, 'home')[0]!.content).toBe(
      'revived on the other device',
    );
  });
});

describe('readSyncNote', () => {
  it('returns a live note as a syncable note', () => {
    const note = createNote(db, 'buy coffee @home');

    expect(readSyncNote(db, note.id)).toEqual({
      id: note.id,
      content: 'buy coffee',
      groups: ['home'],
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
      deletedAt: null,
    });
  });

  it('returns a tombstone with its content for the push', () => {
    const note = createNote(db, 'buy coffee @home');
    deleteNote(db, note.id);

    const tombstone = readSyncNote(db, note.id);
    expect(tombstone!.content).toBe('buy coffee');
    expect(tombstone!.deletedAt).toBe(tombstone!.updatedAt);
  });

  it('returns null for an unknown id', () => {
    expect(readSyncNote(db, 'missing')).toBeNull();
  });
});
