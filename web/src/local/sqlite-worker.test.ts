import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkerRequest, WorkerResponse } from './protocol';

const mocks = vi.hoisted(() => ({
  createNote: vi.fn(),
  listNotes: vi.fn(),
  updateNote: vi.fn(),
  deleteNote: vi.fn(),
  listGroups: vi.fn(),
  deleteGroup: vi.fn(),
  migrate: vi.fn(),
  sqliteDatabase: vi.fn(() => ({ marker: 'database' })),
  installOpfsSAHPoolVfs: vi.fn(),
}));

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

class FakePort {
  messages: WorkerResponse[] = [];
  onmessage: ((event: { data: WorkerRequest }) => void) | null = null;

  postMessage(message: WorkerResponse): void {
    this.messages.push(message);
  }

  send(request: WorkerRequest): void {
    this.onmessage?.({ data: request });
  }

  last(): WorkerResponse {
    return this.messages[this.messages.length - 1]!;
  }
}

let onconnect: ((event: { ports: MessagePort[] }) => void) | null;

beforeEach(async () => {
  vi.clearAllMocks();
  mocks.installOpfsSAHPoolVfs.mockResolvedValue({
    OpfsSAHPoolDb: class {
      exec(): void {
        // no-op
      }
    },
  });

  vi.resetModules();
  await import('./sqlite-worker');
  onconnect = (self as unknown as { onconnect: typeof onconnect }).onconnect;
});

function connect(): FakePort {
  const port = new FakePort();
  onconnect?.({ ports: [port as unknown as MessagePort] });
  return port;
}

async function send(port: FakePort, request: WorkerRequest) {
  port.send(request);
  await vi.waitFor(() => {
    expect(port.messages).toHaveLength(1);
  });
  return port.last();
}

describe('sqlite worker', () => {
  it('creates a note for the requested user', async () => {
    const note = { id: 'note-1' };
    mocks.createNote.mockReturnValue(note);

    const response = await send(connect(), {
      id: 1,
      userId: 'user-1',
      op: 'createNote',
      content: 'buy coffee @home',
    });

    expect(response).toEqual({ id: 1, ok: true, result: note });
    expect(mocks.sqliteDatabase).toHaveBeenCalledTimes(1);
    expect(mocks.migrate).toHaveBeenCalledTimes(1);
    expect(mocks.installOpfsSAHPoolVfs).toHaveBeenCalledWith({
      name: 'flashnotes-user-1',
      directory: '.flashnotes/user-1',
    });
    expect(mocks.createNote).toHaveBeenCalledWith(
      { marker: 'database' },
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

    const response = await send(connect(), {
      id: 2,
      userId: 'user-2',
      op,
      ...extra,
    } as WorkerRequest);

    expect(response).toMatchObject({ id: 2, ok: true });
    expect(operations[expected as keyof typeof operations]).toHaveBeenCalled();
  });
});

describe('multiple connected tabs', () => {
  it('serves two tabs from the same database', async () => {
    mocks.createNote.mockReturnValue({ id: 'note-1' });
    const created = await send(connect(), {
      id: 1,
      userId: 'user-1',
      op: 'createNote',
      content: 'buy coffee @home',
    });
    expect(created).toEqual({ id: 1, ok: true, result: { id: 'note-1' } });

    mocks.listNotes.mockReturnValue(['note-1']);
    const listed = await send(connect(), {
      id: 2,
      userId: 'user-1',
      op: 'listNotes',
      group: 'home',
    });
    expect(listed).toEqual({ id: 2, ok: true, result: ['note-1'] });

    expect(mocks.sqliteDatabase).toHaveBeenCalledTimes(1);
  });

  it('routes each response to the requesting tab only', async () => {
    mocks.listGroups.mockReturnValue([]);
    const firstTab = connect();
    const secondTab = connect();

    firstTab.send({ id: 1, userId: 'user-1', op: 'listGroups' });
    secondTab.send({ id: 2, userId: 'user-1', op: 'listGroups' });

    await vi.waitFor(() => {
      expect(firstTab.messages).toHaveLength(1);
      expect(secondTab.messages).toHaveLength(1);
    });
    expect(firstTab.last().id).toBe(1);
    expect(secondTab.last().id).toBe(2);
  });
});

describe('sqlite worker errors', () => {
  it('reports operation errors back to the requesting tab', async () => {
    mocks.createNote.mockImplementation(() => {
      throw new Error('Note not found');
    });

    const response = await send(connect(), {
      id: 3,
      userId: 'user-3',
      op: 'createNote',
      content: 'buy coffee @home',
    });

    expect(response).toEqual({ id: 3, ok: false, error: 'Note not found' });
  });

  it('reports a friendly error when the database cannot open', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.installOpfsSAHPoolVfs.mockRejectedValue(new Error('no OPFS'));

    const response = await send(connect(), {
      id: 4,
      userId: 'user-4',
      op: 'listGroups',
    });

    expect(response).toEqual({
      id: 4,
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

    const response = await send(connect(), {
      id: 5,
      userId: 'user-5',
      op: 'listGroups',
    });

    expect(response).toEqual({ id: 5, ok: false, error: 'plain failure' });
  });
});
