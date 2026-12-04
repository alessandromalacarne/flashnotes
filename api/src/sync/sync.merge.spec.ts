import { mergeNotes } from './sync.merge.js';
import type { SyncNote } from './sync.types.js';

function note(overrides: Partial<SyncNote> = {}): SyncNote {
  return {
    id: 'note-1',
    content: 'buy coffee',
    groups: ['home'],
    createdAt: new Date('2026-01-01T10:00:00.000Z'),
    updatedAt: new Date('2026-01-01T10:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  };
}

describe('mergeNotes adds notes', () => {
  it('inserts a note the server has never seen', () => {
    const incoming = note();

    const result = mergeNotes([], [incoming]);

    expect(result.notes).toEqual([incoming]);
    expect(result.changed).toEqual([incoming]);
  });

  it('sorts newest first and breaks equal dates by id descending', () => {
    const older = note({
      id: 'note-a',
      createdAt: new Date('2026-01-01T09:00:00.000Z'),
    });
    const newer = note({
      id: 'note-b',
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });
    const sameDateLowId = note({
      id: 'note-c',
      createdAt: new Date('2026-01-01T09:00:00.000Z'),
    });

    const result = mergeNotes([], [older, newer, sameDateLowId]);

    expect(result.notes.map(({ id }) => id)).toEqual([
      'note-b',
      'note-c',
      'note-a',
    ]);
  });
});

describe('mergeNotes resolves conflicts', () => {
  it('keeps the server note when the incoming copy is older', () => {
    const current = note({
      content: 'server',
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    });
    const incoming = note({
      content: 'stale',
      updatedAt: new Date('2026-01-01T12:00:00.000Z'),
    });

    const result = mergeNotes([current], [incoming]);

    expect(result.notes).toEqual([current]);
    expect(result.changed).toEqual([]);
  });

  it('replaces the server note when the incoming copy is newer', () => {
    const current = note({ content: 'old' });
    const incoming = note({
      content: 'new',
      updatedAt: new Date('2026-01-01T11:00:00.000Z'),
    });

    const result = mergeNotes([current], [incoming]);

    expect(result.notes[0]?.content).toBe('new');
    expect(result.changed).toEqual(result.notes);
  });

  it('prefers a tombstone when both copies carry the same timestamp', () => {
    const deleted = note({
      updatedAt: new Date('2026-01-01T11:00:00.000Z'),
      deletedAt: new Date('2026-01-01T11:00:00.000Z'),
    });
    const live = note({
      content: 'resurrected',
      updatedAt: new Date('2026-01-01T11:00:00.000Z'),
    });

    expect(mergeNotes([deleted], [live]).notes[0]?.deletedAt).not.toBeNull();
    expect(mergeNotes([live], [deleted]).notes[0]?.deletedAt).not.toBeNull();
  });

  it('breaks a full tie deterministically so both directions converge', () => {
    const first = note({ content: 'alpha' });
    const second = note({ content: 'beta' });

    const forward = mergeNotes([first], [second]).notes[0];
    const backward = mergeNotes([second], [first]).notes[0];

    expect(forward).toEqual(backward);
  });
});

describe('mergeNotes keeps note metadata', () => {
  it('keeps the earliest creation date', () => {
    const current = note({
      createdAt: new Date('2026-01-02T00:00:00.000Z'),
    });
    const incoming = note({
      content: 'new',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-03T00:00:00.000Z'),
    });

    const result = mergeNotes([current], [incoming]);

    expect(result.notes[0]?.createdAt).toEqual(incoming.createdAt);
  });

  it('does not report an identical copy as changed', () => {
    const current = note();
    const incoming = note();

    const result = mergeNotes([current], [incoming]);

    expect(result.changed).toEqual([]);
  });
});
