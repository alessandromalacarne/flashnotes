import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  RouterToTab,
  TabToRouter,
  WorkerRequest,
  WorkerResponse,
} from './protocol';

// The router fake answers `hello` with a role synchronously, the way the
// real SharedWorker does once the tab's port handler is installed.
class FakeSharedPort {
  onmessage: ((event: MessageEvent<RouterToTab>) => void) | null = null;
  readonly posted: TabToRouter[] = [];
  failPost = false;

  postMessage(message: TabToRouter): void {
    if (this.failPost) {
      throw new Error('posting failed');
    }
    this.posted.push(message);
    if (message.kind === 'hello') {
      const leader = FakeSharedWorker.nextIsLeader;
      this.onmessage?.({
        data: {
          kind: 'role',
          leader,
          leaderTabId: leader ? message.tabId : 'leader-tab',
        },
      } as MessageEvent<RouterToTab>);
    }
  }

  deliver(message: RouterToTab): void {
    this.onmessage?.({ data: message } as MessageEvent<RouterToTab>);
  }
}

class FakeSharedWorker {
  static instances: FakeSharedWorker[] = [];
  static nextIsLeader = true;
  onerror: ((event: Event) => void) | null = null;
  readonly port = new FakeSharedPort();

  constructor() {
    FakeSharedWorker.instances.push(this);
  }
}

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  readonly posted: WorkerRequest[] = [];
  readonly url: URL;
  readonly options: WorkerOptions;
  failPost = false;

  constructor(url: URL, options: WorkerOptions) {
    this.url = url;
    this.options = options;
    FakeWorker.instances.push(this);
  }

  postMessage(message: WorkerRequest): void {
    if (this.failPost) {
      throw new Error('posting failed');
    }
    this.posted.push(message);
  }

  respond(response: WorkerResponse): void {
    this.onmessage?.({ data: response } as MessageEvent<WorkerResponse>);
  }

  crash(): void {
    this.onerror?.(new Event('error'));
  }
}

async function loadStore() {
  return import('./store');
}

type Store = Awaited<ReturnType<typeof loadStore>>;

const forwardedOperations: Array<{
  name: string;
  run: (store: Store) => Promise<unknown>;
  operation: string;
}> = [
  {
    name: 'listNotes',
    run: (store) => store.listNotes('home'),
    operation: 'listNotes',
  },
  {
    name: 'listGroups',
    run: (store) => store.listGroups(),
    operation: 'listGroups',
  },
  {
    name: 'deleteNote',
    run: (store) => store.deleteNote('note-1'),
    operation: 'deleteNote',
  },
  {
    name: 'deleteGroup',
    run: (store) => store.deleteGroup('group-1'),
    operation: 'deleteGroup',
  },
  {
    name: 'updateNote',
    run: (store) => store.updateNote('note-1', 'tea @work'),
    operation: 'updateNote',
  },
];

beforeEach(() => {
  vi.resetModules();
  FakeWorker.instances = [];
  FakeSharedWorker.instances = [];
  FakeSharedWorker.nextIsLeader = true;
  vi.stubGlobal('Worker', FakeWorker);
  vi.stubGlobal('SharedWorker', FakeSharedWorker);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('setLocalUser', () => {
  it('keeps guest notes separate from each signed-in account', async () => {
    const store = await loadStore();
    store.setLocalUser(null);
    const guestOperation = store.listGroups();
    const worker = FakeWorker.instances[0]!;
    expect(worker.posted[0]!.userId).toBe('browser-local');
    worker.respond({
      requestId: worker.posted[0]!.requestId,
      ok: true,
      result: [],
    });
    await guestOperation;

    store.setLocalUser('user-1');
    const firstAccountOperation = store.listGroups();
    expect(worker.posted[1]!.userId).toBe('user-1');
    expect(worker.posted[1]).not.toHaveProperty('legacyUserId');
    worker.respond({
      requestId: worker.posted[1]!.requestId,
      ok: true,
      result: [],
    });
    await firstAccountOperation;

    store.setLocalUser('user-2');
    const secondAccountOperation = store.listGroups();
    expect(worker.posted[2]!.userId).toBe('user-2');
    expect(worker.posted[2]).not.toHaveProperty('legacyUserId');
    worker.respond({
      requestId: worker.posted[2]!.requestId,
      ok: true,
      result: [],
    });
    await secondAccountOperation;
  });

  it('waits for auth restoration before selecting the database', async () => {
    const store = await loadStore();
    const operation = store.listGroups();

    expect(FakeWorker.instances).toHaveLength(0);

    store.setLocalUser('user-1');
    await vi.waitFor(() => expect(FakeWorker.instances).toHaveLength(1));

    const worker = FakeWorker.instances[0]!;
    expect(worker.posted[0]!.userId).toBe('user-1');
    worker.respond({
      requestId: worker.posted[0]!.requestId,
      ok: true,
      result: [],
    });
    await operation;
  });
});

describe('database identity', () => {
  it('reuses the browser database identity after the store is reloaded', async () => {
    const firstStore = await loadStore();
    firstStore.setLocalUser('user-1');
    const firstOperation = firstStore.listGroups();
    const firstWorker = FakeWorker.instances[0]!;
    const databaseId = firstWorker.posted[0]!.userId;
    firstWorker.respond({
      requestId: firstWorker.posted[0]!.requestId,
      ok: true,
      result: [],
    });
    await firstOperation;

    vi.resetModules();
    FakeWorker.instances = [];
    const reloadedStore = await loadStore();
    reloadedStore.setLocalUser('user-1');
    const reloadedOperation = reloadedStore.listGroups();
    const reloadedWorker = FakeWorker.instances[0]!;

    expect(databaseId).toBe('user-1');
    expect(reloadedWorker.posted[0]!.userId).toBe('user-1');
    reloadedWorker.respond({
      requestId: reloadedWorker.posted[0]!.requestId,
      ok: true,
      result: [],
    });
    await reloadedOperation;
  });
});

describe('worker requests', () => {
  it('sends createNote for the signed-in user and resolves the result', async () => {
    const store = await loadStore();
    store.setLocalUser('user-1');
    const note = {
      id: 'note-1',
      content: 'buy coffee',
      createdAt: '2026-01-01T00:00:00.000Z',
      groups: [{ id: 'group-1', name: 'home' }],
    };

    const pending = store.createNote('buy coffee @home');

    const worker = FakeWorker.instances[0]!;
    expect(worker.posted).toHaveLength(1);
    expect(worker.posted[0]).toMatchObject({
      userId: 'user-1',
      op: 'createNote',
      content: 'buy coffee @home',
    });

    worker.respond({
      requestId: worker.posted[0]!.requestId,
      ok: true,
      result: note,
    });
    await expect(pending).resolves.toEqual(note);
  });
});

describe('worker forwarding', () => {
  for (const { name, run, operation } of forwardedOperations) {
    it(`forwards ${name} to the worker`, async () => {
      const store = await loadStore();
      store.setLocalUser('user-1');

      const pending = run(store);
      const worker = FakeWorker.instances[0]!;
      expect(worker.posted[0]!.op).toBe(operation);

      worker.respond({
        requestId: worker.posted[0]!.requestId,
        ok: true,
        result: [],
      });
      await pending;
    });
  }
});

describe('worker responses', () => {
  it('rejects with the error the worker reports', async () => {
    const store = await loadStore();
    store.setLocalUser('user-1');

    const pending = store.updateNote('missing', 'tea @work');
    const worker = FakeWorker.instances[0]!;
    worker.respond({
      requestId: worker.posted[0]!.requestId,
      ok: false,
      error: 'Note not found',
    });

    await expect(pending).rejects.toThrow('Note not found');
  });

  it('reuses one worker for later operations', async () => {
    const store = await loadStore();
    store.setLocalUser('user-1');

    const first = store.listGroups();
    FakeWorker.instances[0]!.respond({
      requestId: FakeWorker.instances[0]!.posted[0]!.requestId,
      ok: true,
      result: [],
    });
    await first;

    const second = store.listGroups();
    FakeWorker.instances[0]!.respond({
      requestId: FakeWorker.instances[0]!.posted[1]!.requestId,
      ok: true,
      result: [],
    });
    await second;

    expect(FakeWorker.instances).toHaveLength(1);
  });
});

describe('mutation notifications', () => {
  function respondLast(note?: unknown): void {
    const worker = FakeWorker.instances[0]!;
    worker.respond({
      requestId: worker.posted[worker.posted.length - 1]!.requestId,
      ok: true,
      result: note ?? [],
    });
  }

  it('notifies the listener with the note id after a signed-in mutation', async () => {
    const store = await loadStore();
    store.setLocalUser('user-1');
    const notified: string[] = [];
    store.setMutationSync((noteId) => notified.push(noteId));
    const note = {
      id: 'note-1',
      content: 'buy coffee',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      groups: [],
    };

    const pending = store.createNote('buy coffee @home');
    respondLast(note);
    await pending;
    respondLast();
    await vi.waitFor(() => expect(notified).toEqual(['note-1']));
  });

  it('stays silent for the anonymous workspace', async () => {
    const store = await loadStore();
    store.setLocalUser(null);
    const notified: string[] = [];
    store.setMutationSync((noteId) => notified.push(noteId));

    const pending = store.createNote('buy coffee @home');
    respondLast({ id: 'note-1' });
    await pending;

    expect(notified).toEqual([]);
  });

  it('notifies after a delete with the deleted note id', async () => {
    const store = await loadStore();
    store.setLocalUser('user-1');
    const notified: string[] = [];
    store.setMutationSync((noteId) => notified.push(noteId));

    const pending = store.deleteNote('note-1');
    respondLast();
    await pending;

    expect(notified).toEqual(['note-1']);
  });
});

describe('applyServerNotes notifications', () => {
  it('notifies notes-changed subscribers after server notes land', async () => {
    const store = await loadStore();
    store.setLocalUser('user-1');
    const listener = vi.fn();
    store.subscribeNotesChanged(listener);

    const applied = store.applyServerNotes([]);
    const worker = FakeWorker.instances[0]!;
    worker.respond({
      requestId: worker.posted[worker.posted.length - 1]!.requestId,
      ok: true,
      result: undefined,
    });
    await applied;

    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('group deletion notifications', () => {
  function respond(result: unknown): void {
    const worker = FakeWorker.instances[0]!;
    worker.respond({
      requestId: worker.posted[worker.posted.length - 1]!.requestId,
      ok: true,
      result,
    });
  }

  it('notifies once per affected note', async () => {
    const store = await loadStore();
    store.setLocalUser('user-1');
    const notified: string[] = [];
    store.setMutationSync((noteId) => notified.push(noteId));

    const pending = store.deleteGroup('group-1');
    respond(['note-1', 'note-2']);
    await pending;

    expect(notified).toEqual(['note-1', 'note-2']);
  });

  it('stays silent for the anonymous workspace', async () => {
    const store = await loadStore();
    store.setLocalUser(null);
    const notified: string[] = [];
    store.setMutationSync((noteId) => notified.push(noteId));

    const pending = store.deleteGroup('group-1');
    respond(['note-1']);
    await pending;

    expect(notified).toEqual([]);
  });
});

describe('worker failures', () => {
  it('rejects every pending operation when the worker crashes', async () => {
    const store = await loadStore();
    store.setLocalUser('user-1');

    const pending = store.createNote('buy coffee @home');
    FakeWorker.instances[0]!.crash();

    await expect(pending).rejects.toThrow('Local storage is unavailable');
  });

  it('starts a fresh worker after a crash', async () => {
    const store = await loadStore();
    store.setLocalUser('user-1');

    store.createNote('buy coffee @home').catch(() => undefined);
    FakeWorker.instances[0]!.crash();

    store.listGroups().catch(() => undefined);
    expect(FakeWorker.instances).toHaveLength(2);
  });

  it('rejects when the browser cannot start a worker', async () => {
    vi.stubGlobal(
      'Worker',
      class {
        constructor() {
          throw new Error('no workers here');
        }
      },
    );
    const store = await loadStore();
    store.setLocalUser('user-1');

    await expect(store.listGroups()).rejects.toThrow(
      'Local storage is unavailable',
    );
  });

  it('rejects when posting to the worker fails', async () => {
    const store = await loadStore();
    store.setLocalUser('user-1');

    const first = store.listGroups();
    const worker = FakeWorker.instances[0]!;
    worker.respond({
      requestId: worker.posted[0]!.requestId,
      ok: true,
      result: [],
    });
    await first;

    worker.failPost = true;
    await expect(store.listGroups()).rejects.toThrow(
      'Local storage is unavailable',
    );
  });
});

describe('follower routing', () => {
  it('relays requests through the shared worker and resolves responses', async () => {
    FakeSharedWorker.nextIsLeader = false;
    const store = await loadStore();
    store.setLocalUser('user-1');

    const pending = store.listGroups();

    const shared = FakeSharedWorker.instances[0]!;
    const request = shared.port.posted.find((m) => m.kind === 'request');
    if (!request || request.kind !== 'request') {
      throw new Error('expected a relayed request');
    }
    expect(request.request).toMatchObject({
      op: 'listGroups',
      userId: 'user-1',
    });
    expect(FakeWorker.instances).toHaveLength(0);

    shared.port.deliver({
      kind: 'response',
      tabId: request.tabId,
      requestId: request.requestId,
      response: { requestId: request.requestId, ok: true, result: [] },
    });
    await expect(pending).resolves.toEqual([]);
  });

  it('rejects pending writes when a new leader takes over', async () => {
    FakeSharedWorker.nextIsLeader = false;
    const store = await loadStore();
    store.setLocalUser('user-1');

    const pending = store.createNote('buy coffee @home');

    const shared = FakeSharedWorker.instances[0]!;
    const hello = shared.port.posted[0]!;
    if (hello.kind !== 'hello') {
      throw new Error('expected a hello');
    }
    shared.port.deliver({
      kind: 'role',
      leader: true,
      leaderTabId: hello.tabId,
    });
    await expect(pending).rejects.toThrow('Local storage is unavailable');

    const next = store.listGroups();
    const worker = FakeWorker.instances[0]!;
    worker.respond({
      requestId: worker.posted[0]!.requestId,
      ok: true,
      result: [],
    });
    await expect(next).resolves.toEqual([]);
  });
});

describe('follower clearUserData routing', () => {
  it('relays clearUserData through the shared worker to the leader', async () => {
    FakeSharedWorker.nextIsLeader = false;
    const store = await loadStore();
    store.setLocalUser('user-1');

    const pending = store.clearUserData('user-1');

    const shared = FakeSharedWorker.instances[0]!;
    const request = shared.port.posted.find((m) => m.kind === 'request');
    if (!request || request.kind !== 'request') {
      throw new Error('expected a relayed request');
    }
    expect(request.request).toMatchObject({
      op: 'clearUserData',
      userId: 'user-1',
    });
    expect(FakeWorker.instances).toHaveLength(0);

    shared.port.deliver({
      kind: 'response',
      tabId: request.tabId,
      requestId: request.requestId,
      response: {
        requestId: request.requestId,
        ok: true,
        result: undefined,
      },
    });
    await expect(pending).resolves.toBeUndefined();
  });
});
