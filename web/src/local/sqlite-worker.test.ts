import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PROTOCOL_PROBE_RESULT,
  type WorkerRequest,
  type WorkerResponse,
} from './protocol';

const mocks = vi.hoisted(() => {
  const closeDatabase = vi.fn();
  return {
    readAllNotes: vi.fn(),
    applyServerNotes: vi.fn(),
    createNote: vi.fn(),
    listNotes: vi.fn(),
    updateNote: vi.fn(),
    deleteNote: vi.fn(),
    listGroups: vi.fn(),
    deleteGroup: vi.fn(),
    migrate: vi.fn(),
    closeDatabase,
    wipeFiles: vi.fn(),
    sqliteDatabase: vi.fn(() => ({ marker: 'database', close: closeDatabase })),
    installOpfsSAHPoolVfs: vi.fn(),
  };
});

vi.mock('@sqlite.org/sqlite-wasm', () => ({
  default: vi.fn(async () => ({
    installOpfsSAHPoolVfs: mocks.installOpfsSAHPoolVfs,
  })),
}));

// Stryker's sandbox cannot serve the real wasm asset through Vite's `?url`
// transform; the worker test only exercises dispatch, not wasm loading.
vi.mock('@sqlite.org/sqlite-wasm/sqlite3.wasm?url', () => ({
  default: 'sqlite3.wasm',
}));

vi.mock('./database', () => ({
  migrate: mocks.migrate,
  sqliteDatabase: mocks.sqliteDatabase,
}));

vi.mock('./notes-db', () => ({
  createNote: mocks.createNote,
  listNotes: mocks.listNotes,
  updateNote: mocks.updateNote,
  deleteNote: mocks.deleteNote,
  listGroups: mocks.listGroups,
  deleteGroup: mocks.deleteGroup,
}));

vi.mock('./sync-db', () => ({
  readAllNotes: mocks.readAllNotes,
  applyServerNotes: mocks.applyServerNotes,
  readSyncNote: vi.fn(),
}));

const posted: WorkerResponse[] = [];
let onmessage: (event: { data: WorkerRequest }) => void;

beforeEach(async () => {
  posted.length = 0;
  vi.clearAllMocks();
  mocks.installOpfsSAHPoolVfs.mockResolvedValue({
    OpfsSAHPoolDb: class {
      exec(): void {
        // no-op
      }
    },
    wipeFiles: mocks.wipeFiles,
  });

  vi.stubGlobal('postMessage', (message: WorkerResponse) => {
    posted.push(message);
  });
  vi.resetModules();
  await import('./sqlite-worker');
  onmessage = (self as unknown as { onmessage: typeof onmessage }).onmessage;
});

async function send(request: WorkerRequest) {
  posted.length = 0;
  onmessage({ data: request });
  await vi.waitFor(() => {
    expect(posted).toHaveLength(1);
  });
  return posted[0]!;
}

async function dispatch(request: WorkerRequest) {
  onmessage({ data: request });
  await vi.waitFor(() => {
    expect(posted.some((r) => r.requestId === request.requestId)).toBe(true);
  });
  return posted.find((r) => r.requestId === request.requestId)!;
}

function holdWipeFiles(): () => void {
  let release!: () => void;
  mocks.wipeFiles.mockImplementation(
    () =>
      new Promise<void>((resolve) => {
        release = resolve;
      }),
  );
  return () => release();
}

describe('sqlite worker', () => {
  it('creates a note for the requested user', async () => {
    const note = { id: 'note-1' };
    mocks.createNote.mockReturnValue(note);

    const response = await send({
      requestId: 1,
      userId: 'user-1',
      op: 'createNote',
      content: 'buy coffee @home',
    });

    expect(response).toEqual({ requestId: 1, ok: true, result: note });
    expect(mocks.sqliteDatabase).toHaveBeenCalledTimes(1);
    expect(mocks.migrate).toHaveBeenCalledTimes(1);
    expect(mocks.installOpfsSAHPoolVfs).toHaveBeenCalledWith({
      name: 'flashnotes-user-1',
      directory: '.flashnotes/user-1',
    });
    expect(mocks.createNote).toHaveBeenCalledWith(
      { marker: 'database', close: mocks.closeDatabase },
      'buy coffee @home',
    );
  });

  it.each([
    ['listNotes', { group: 'home' }, 'listNotes'],
    ['listGroups', {}, 'listGroups'],
    ['deleteNote', { noteId: 'note-1' }, 'deleteNote'],
    ['deleteGroup', { groupId: 'group-1' }, 'deleteGroup'],
    ['updateNote', { noteId: 'note-1', content: 'tea @work' }, 'updateNote'],
  ])('forwards %s to the local operations', async (op, extra, expected) => {
    const operations = {
      listNotes: mocks.listNotes,
      listGroups: mocks.listGroups,
      deleteNote: mocks.deleteNote,
      deleteGroup: mocks.deleteGroup,
      updateNote: mocks.updateNote,
    };
    operations[expected as keyof typeof operations].mockReturnValue('result');

    const response = await send({
      requestId: 2,
      userId: 'user-2',
      op,
      ...extra,
    } as WorkerRequest);

    expect(response).toMatchObject({ requestId: 2, ok: true });
    expect(operations[expected as keyof typeof operations]).toHaveBeenCalled();
  });
});

describe('sqlite worker clearUserData', () => {
  it('closes the open database and wipes its pool files', async () => {
    mocks.createNote.mockReturnValue({ id: 'note-1' });
    await send({
      requestId: 1,
      userId: 'user-1',
      op: 'createNote',
      content: 'buy coffee @home',
    });

    const response = await send({
      requestId: 2,
      userId: 'user-1',
      op: 'clearUserData',
    });

    expect(response).toEqual({ requestId: 2, ok: true, result: undefined });
    expect(mocks.closeDatabase).toHaveBeenCalledTimes(1);
    expect(mocks.wipeFiles).toHaveBeenCalledTimes(1);
    expect(mocks.installOpfsSAHPoolVfs).toHaveBeenCalledWith({
      name: 'flashnotes-user-1',
      directory: '.flashnotes/user-1',
    });
  });

  it('wipes pool files left by a previous session without opening a database', async () => {
    const response = await send({
      requestId: 3,
      userId: 'user-9',
      op: 'clearUserData',
    });

    expect(response).toEqual({ requestId: 3, ok: true, result: undefined });
    expect(mocks.wipeFiles).toHaveBeenCalledTimes(1);
    expect(mocks.sqliteDatabase).not.toHaveBeenCalled();
    expect(mocks.migrate).not.toHaveBeenCalled();
  });

  it('reports a friendly error when the pool cannot be wiped', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.wipeFiles.mockRejectedValue(new Error('cannot wipe'));

    const response = await send({
      requestId: 4,
      userId: 'user-4',
      op: 'clearUserData',
    });

    expect(response).toEqual({
      requestId: 4,
      ok: false,
      error:
        'Local storage is unavailable. This browser cannot open the local notes database.',
    });
    logged.mockRestore();
  });
});

describe('sqlite worker clearUserData after open failures', () => {
  it('wipes the pool when opening the database previously failed', async () => {
    // A previous test left wipeFiles rejecting; clearAllMocks keeps that.
    mocks.wipeFiles.mockReset();
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.installOpfsSAHPoolVfs.mockRejectedValueOnce(new Error('no OPFS'));
    const failed = await send({
      requestId: 1,
      userId: 'user-1',
      op: 'listGroups',
    });
    expect(failed).toMatchObject({ ok: false });

    const response = await send({
      requestId: 2,
      userId: 'user-1',
      op: 'clearUserData',
    });

    expect(response).toEqual({ requestId: 2, ok: true, result: undefined });
    expect(mocks.wipeFiles).toHaveBeenCalledTimes(1);
    logged.mockRestore();
  });

  it('wipes the pool when closing the open database throws', async () => {
    mocks.wipeFiles.mockReset();
    mocks.createNote.mockReturnValue({ id: 'note-1' });
    await send({
      requestId: 1,
      userId: 'user-1',
      op: 'createNote',
      content: 'buy coffee @home',
    });
    mocks.closeDatabase.mockImplementationOnce(() => {
      throw new Error('close failed');
    });

    const response = await send({
      requestId: 2,
      userId: 'user-1',
      op: 'clearUserData',
    });

    expect(response).toEqual({ requestId: 2, ok: true, result: undefined });
    expect(mocks.wipeFiles).toHaveBeenCalledTimes(1);
  });
});

describe('sqlite worker protocol probe', () => {
  it('answers the probe with the protocol result without opening a database', async () => {
    const response = await send({
      requestId: 5,
      userId: 'user-1',
      op: 'protocolProbe',
    });

    expect(response).toEqual({
      requestId: 5,
      ok: true,
      result: PROTOCOL_PROBE_RESULT,
    });
    expect(mocks.sqliteDatabase).not.toHaveBeenCalled();
    expect(mocks.migrate).not.toHaveBeenCalled();
  });

  it('reports an unknown operation instead of silently succeeding', async () => {
    const response = await send({
      requestId: 6,
      userId: 'user-1',
      op: 'bogusOperation',
    } as unknown as WorkerRequest);

    expect(response).toEqual({
      requestId: 6,
      ok: false,
      error: 'Unknown local operation',
    });
  });
});

describe('sqlite worker per-user ordering', () => {
  it('holds a same-user operation until the wipe finishes', async () => {
    mocks.createNote.mockReturnValue({ id: 'note-1' });
    await send({
      requestId: 1,
      userId: 'user-1',
      op: 'createNote',
      content: 'buy coffee @home',
    });
    const release = holdWipeFiles();
    const clearing = dispatch({
      requestId: 2,
      userId: 'user-1',
      op: 'clearUserData',
    });
    await vi.waitFor(() => expect(mocks.wipeFiles).toHaveBeenCalledTimes(1));

    const creating = dispatch({
      requestId: 3,
      userId: 'user-1',
      op: 'createNote',
      content: 'tea @work',
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mocks.createNote).toHaveBeenCalledTimes(1);
    expect(mocks.sqliteDatabase).toHaveBeenCalledTimes(1);

    release();
    await expect(clearing).resolves.toEqual({
      requestId: 2,
      ok: true,
      result: undefined,
    });
    await expect(creating).resolves.toMatchObject({ requestId: 3, ok: true });
    expect(mocks.createNote).toHaveBeenCalledTimes(2);
    expect(mocks.sqliteDatabase).toHaveBeenCalledTimes(2);
    expect(mocks.wipeFiles.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.sqliteDatabase.mock.invocationCallOrder[1]!,
    );
  });
});

describe('sqlite worker cross-user ordering', () => {
  it('lets another user run while a wipe is still pending', async () => {
    mocks.createNote.mockReturnValue({ id: 'note-1' });
    await send({
      requestId: 1,
      userId: 'user-1',
      op: 'createNote',
      content: 'buy coffee @home',
    });
    const release = holdWipeFiles();
    const clearing = dispatch({
      requestId: 2,
      userId: 'user-1',
      op: 'clearUserData',
    });
    await vi.waitFor(() => expect(mocks.wipeFiles).toHaveBeenCalledTimes(1));

    const creating = dispatch({
      requestId: 3,
      userId: 'user-2',
      op: 'createNote',
      content: 'tea @work',
    });
    await expect(creating).resolves.toMatchObject({ requestId: 3, ok: true });
    expect(mocks.createNote).toHaveBeenCalledTimes(2);

    release();
    await expect(clearing).resolves.toMatchObject({ requestId: 2, ok: true });
  });
});

describe('sqlite worker maintenance ops', () => {
  it('is a no-op migration when no legacy pool exists', async () => {
    const response = await send({
      requestId: 7,
      userId: 'browser-local',
      op: 'migrateLegacyUser',
      legacyUserId: 'user-9',
    });

    expect(response).toMatchObject({ requestId: 7, ok: true });
    expect(mocks.applyServerNotes).not.toHaveBeenCalled();
  });

  it('merges a legacy pool into the local database and wipes it', async () => {
    // Ordering tests above leave wipeFiles pending forever; clearAllMocks
    // keeps that implementation, so reset it before relying on the wipe.
    mocks.wipeFiles.mockReset();
    const notes = [{ id: 'note-1', content: 'buy coffee' }];
    mocks.readAllNotes.mockReturnValue(notes);
    vi.stubGlobal('navigator', {
      ...window.navigator,
      storage: {
        getDirectory: async () => ({
          getDirectoryHandle: async () => ({
            getDirectoryHandle: async () => ({}),
          }),
        }),
      },
    });

    const response = await send({
      requestId: 8,
      userId: 'browser-local',
      op: 'migrateLegacyUser',
      legacyUserId: 'user-9',
    });

    expect(response).toMatchObject({ requestId: 8, ok: true });
    expect(mocks.applyServerNotes).toHaveBeenCalledWith(
      expect.objectContaining({ marker: 'database' }),
      notes,
    );
    expect(mocks.wipeFiles).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});

describe('sqlite worker errors', () => {
  it('reports operation errors back to the main thread', async () => {
    mocks.createNote.mockImplementation(() => {
      throw new Error('Note not found');
    });

    const response = await send({
      requestId: 3,
      userId: 'user-3',
      op: 'createNote',
      content: 'buy coffee @home',
    });

    expect(response).toEqual({
      requestId: 3,
      ok: false,
      error: 'Note not found',
    });
  });

  it('reports a friendly error when the database cannot open', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.installOpfsSAHPoolVfs.mockRejectedValue(new Error('no OPFS'));

    const response = await send({
      requestId: 4,
      userId: 'user-4',
      op: 'listGroups',
    });

    expect(response).toEqual({
      requestId: 4,
      ok: false,
      error:
        'Local storage is unavailable. This browser cannot open the local notes database.',
    });
    logged.mockRestore();
  });

  it('stringifies a non-Error failure', async () => {
    mocks.listGroups.mockImplementation(() => {
      throw 'plain failure';
    });

    const response = await send({
      requestId: 5,
      userId: 'user-5',
      op: 'listGroups',
    });

    expect(response).toEqual({
      requestId: 5,
      ok: false,
      error: 'plain failure',
    });
  });
});
