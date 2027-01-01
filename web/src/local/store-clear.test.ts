import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PROTOCOL_PROBE_RESULT,
  STORAGE_UNAVAILABLE,
  type RouterToTab,
  type TabToRouter,
  type WorkerRequest,
  type WorkerResponse,
} from './protocol';

// The router fake answers `hello` with a role synchronously, the way the
// real SharedWorker does once the tab's port handler is installed.
class FakeSharedPort {
  onmessage: ((event: MessageEvent<RouterToTab>) => void) | null = null;
  readonly posted: TabToRouter[] = [];

  postMessage(message: TabToRouter): void {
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

  constructor() {
    FakeWorker.instances.push(this);
  }

  postMessage(message: WorkerRequest): void {
    this.posted.push(message);
  }

  respond(response: WorkerResponse): void {
    this.onmessage?.({ data: response } as MessageEvent<WorkerResponse>);
  }
}

async function loadStore() {
  return import('./store');
}

type RelayedRequest = Extract<TabToRouter, { kind: 'request' }>;

function relayedRequests(port: FakeSharedPort): RelayedRequest[] {
  return port.posted.filter((m): m is RelayedRequest => m.kind === 'request');
}

function answerRelayedRequest(
  port: FakeSharedPort,
  request: RelayedRequest,
  result: unknown,
): void {
  port.deliver({
    kind: 'response',
    tabId: request.tabId,
    requestId: request.requestId,
    response: { requestId: request.requestId, ok: true, result },
  });
}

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

describe('follower clearUserData routing', () => {
  it('relays clearUserData through the shared worker to the leader', async () => {
    FakeSharedWorker.nextIsLeader = false;
    const store = await loadStore();
    // Linked user differs from the addressed user on purpose: routing by
    // the linked user instead of the argument would send the wipe to user-2.
    store.setLinkedUser('user-2');

    const pending = store.clearUserData('user-1');

    const shared = FakeSharedWorker.instances[0]!;
    const probe = relayedRequests(shared.port)[0]!;
    expect(probe.request).toMatchObject({
      op: 'protocolProbe',
      userId: 'user-1',
    });
    expect(FakeWorker.instances).toHaveLength(0);

    answerRelayedRequest(shared.port, probe, PROTOCOL_PROBE_RESULT);
    await vi.waitFor(() =>
      expect(relayedRequests(shared.port)).toHaveLength(2),
    );
    const clear = relayedRequests(shared.port)[1]!;
    expect(clear.request).toMatchObject({
      op: 'clearUserData',
      userId: 'user-1',
    });

    answerRelayedRequest(shared.port, clear, undefined);
    await expect(pending).resolves.toBeUndefined();
  });
});

describe('clearUserData with a legacy leader', () => {
  it.each([undefined, null, 'legacy-result'])(
    'rejects when a legacy leader answers the probe with %s instead of deleting the account over an unwiped local copy',
    async (legacyResult) => {
      FakeSharedWorker.nextIsLeader = false;
      const store = await loadStore();
      store.setLinkedUser('user-1');

      const pending = store.clearUserData('user-1');

      const shared = FakeSharedWorker.instances[0]!;
      const probe = relayedRequests(shared.port)[0]!;
      expect(probe.request).toMatchObject({
        op: 'protocolProbe',
        userId: 'user-1',
      });
      // A legacy leader does not know the probe, so it never answers with
      // the protocol result — whatever else it answers must not pass.
      answerRelayedRequest(shared.port, probe, legacyResult);

      await expect(pending).rejects.toThrow(STORAGE_UNAVAILABLE);
      expect(relayedRequests(shared.port)).toHaveLength(1);
    },
  );
});

describe('clearUserData with a legacy worker', () => {
  it.each([undefined, null, 'legacy-result'])(
    'rejects when the dedicated worker answers the probe with %s without wiping',
    async (legacyResult) => {
      const store = await loadStore();
      store.setLinkedUser('user-1');

      const pending = store.clearUserData('user-1');

      const worker = FakeWorker.instances[0]!;
      expect(worker.posted[0]).toMatchObject({
        op: 'protocolProbe',
        userId: 'user-1',
      });
      worker.respond({
        requestId: worker.posted[0]!.requestId,
        ok: true,
        result: legacyResult,
      });

      await expect(pending).rejects.toThrow(STORAGE_UNAVAILABLE);
      expect(worker.posted).toHaveLength(1);
    },
  );
});
