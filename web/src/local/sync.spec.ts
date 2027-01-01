import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pushSync } from '../api';
import {
  applyServerNotes,
  readAllNotes,
  readSyncNote,
  setMutationSync,
} from './store';
import {
  disableSync,
  enableSync,
  initialSync,
  setSyncStatusListener,
  syncNoteChange,
} from './sync';
import { MAX_SYNC_NOTES_PER_PUSH } from '@flashnotes/core';
import type { SyncNote, SyncState } from '../api';

vi.mock('../api', () => ({ pushSync: vi.fn() }));
vi.mock('./store', () => ({
  applyServerNotes: vi.fn(),
  readAllNotes: vi.fn(),
  readSyncNote: vi.fn(),
  setMutationSync: vi.fn(),
}));

function syncNote(id: string): SyncNote {
  return {
    id,
    content: 'buy coffee',
    groups: ['home'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
  };
}

function stateWith(notes: SyncNote[]): SyncState {
  return { revision: 1, notes };
}

const mockedPush = vi.mocked(pushSync);
const mockedReadAllNotes = vi.mocked(readAllNotes);
const mockedReadSyncNote = vi.mocked(readSyncNote);
const mockedApply = vi.mocked(applyServerNotes);
const mockedSetMutationSync = vi.mocked(setMutationSync);

function fireMutation(noteId: string): void {
  const handler = mockedSetMutationSync.mock.calls.at(-1)![0]!;
  handler(noteId);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('initialSync batches', () => {
  it('pushes every local note and stores the merged state', async () => {
    const local = [syncNote('note-1'), syncNote('note-2')];
    mockedReadAllNotes.mockResolvedValue(local);
    const merged = stateWith([...local, syncNote('note-3')]);
    mockedPush.mockResolvedValue(merged);

    await initialSync();

    expect(mockedPush).toHaveBeenCalledWith(local);
    expect(mockedApply).toHaveBeenCalledWith(merged.notes);
  });

  it('pushes an empty batch to pull the server state', async () => {
    mockedReadAllNotes.mockResolvedValue([]);
    const server = stateWith([syncNote('note-9')]);
    mockedPush.mockResolvedValue(server);

    await initialSync();

    expect(mockedPush).toHaveBeenCalledWith([]);
    expect(mockedApply).toHaveBeenCalledWith(server.notes);
  });

  it('splits pushes larger than the per-push limit into chunks', async () => {
    const local = Array.from({ length: MAX_SYNC_NOTES_PER_PUSH + 1 }, (_, i) =>
      syncNote(`note-${i}`),
    );
    mockedReadAllNotes.mockResolvedValue(local);
    mockedPush.mockResolvedValue(stateWith(local));

    await initialSync();

    expect(mockedPush).toHaveBeenCalledTimes(2);
    expect(mockedPush.mock.calls[0]![0]).toHaveLength(MAX_SYNC_NOTES_PER_PUSH);
    expect(mockedPush.mock.calls[1]![0]).toHaveLength(1);
  });
});

describe('initialSync session guard', () => {
  it('stops between batches when the session is superseded', async () => {
    const local = Array.from({ length: MAX_SYNC_NOTES_PER_PUSH + 1 }, (_, i) =>
      syncNote(`note-${i}`),
    );
    mockedReadAllNotes.mockResolvedValue(local);
    let current = true;
    mockedPush.mockImplementation(async () => {
      current = false;
      return stateWith(local);
    });

    await initialSync(() => current);

    expect(mockedPush).toHaveBeenCalledTimes(1);
  });

  it('does not report a failure that lands after the session ended', async () => {
    mockedReadAllNotes.mockResolvedValue([syncNote('note-1')]);
    let current = true;
    mockedPush.mockImplementation(async () => {
      current = false;
      throw new Error('Network unreachable');
    });
    const listener = vi.fn();
    setSyncStatusListener(listener);

    await expect(initialSync(() => current)).rejects.toThrow(
      'Network unreachable',
    );
    setSyncStatusListener(null);

    expect(listener).not.toHaveBeenCalledWith(true);
  });
});

describe('initialSync failures', () => {
  it('reports a failure to read local notes and rethrows it', async () => {
    mockedReadAllNotes.mockRejectedValue(new Error('database closed'));
    const listener = vi.fn();
    setSyncStatusListener(listener);

    await expect(initialSync()).rejects.toThrow('database closed');
    setSyncStatusListener(null);

    expect(listener).toHaveBeenCalledWith(true);
  });

  it('rethrows API failures so callers decide how to report them', async () => {
    mockedReadAllNotes.mockResolvedValue([syncNote('note-1')]);
    mockedPush.mockRejectedValue(new Error('Network unreachable'));

    await expect(initialSync()).rejects.toThrow('Network unreachable');
  });
});

describe('mutation trigger', () => {
  it('registers itself with the local store', () => {
    enableSync();

    expect(mockedSetMutationSync).toHaveBeenCalled();
  });

  it('pushes the changed note when sync is enabled', async () => {
    enableSync();
    const changed = syncNote('note-1');
    mockedReadSyncNote.mockResolvedValue(changed);
    mockedPush.mockResolvedValue(stateWith([changed]));

    fireMutation('note-1');
    await vi.waitFor(() => expect(mockedPush).toHaveBeenCalledWith([changed]));
  });

  it('stays silent when sync is disabled', async () => {
    enableSync();
    disableSync();
    mockedReadSyncNote.mockResolvedValue(syncNote('note-1'));

    fireMutation('note-1');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(mockedPush).not.toHaveBeenCalled();
  });

  it('swallows push failures so a mutation never surfaces a sync error', async () => {
    enableSync();
    mockedReadSyncNote.mockResolvedValue(syncNote('note-1'));
    mockedPush.mockRejectedValue(new Error('Network unreachable'));

    expect(() => fireMutation('note-1')).not.toThrow();
    await vi.waitFor(() => expect(mockedPush).toHaveBeenCalled());
  });
});

describe('syncNoteChange', () => {
  it('pushes one note and stores the merged state', async () => {
    const changed = syncNote('note-1');
    const merged = stateWith([changed, syncNote('note-2')]);
    mockedPush.mockResolvedValue(merged);

    await syncNoteChange(changed);

    expect(mockedPush).toHaveBeenCalledWith([changed]);
    expect(mockedApply).toHaveBeenCalledWith(merged.notes);
  });
});
