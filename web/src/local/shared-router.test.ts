import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RouterToTab, TabToRouter } from './protocol';

type CloseListener = () => void;

class FakePort {
  messages: RouterToTab[] = [];
  onmessage: ((event: { data: TabToRouter }) => void) | null = null;
  #closeListeners: CloseListener[] = [];

  postMessage(message: RouterToTab): void {
    this.messages.push(message);
  }

  addEventListener(type: string, listener: CloseListener): void {
    if (type === 'close') {
      this.#closeListeners.push(listener);
    }
  }

  send(message: TabToRouter): void {
    this.onmessage?.({ data: message });
  }

  disconnect(): void {
    for (const listener of this.#closeListeners) {
      listener();
    }
  }

  last(): RouterToTab {
    return this.messages[this.messages.length - 1]!;
  }
}

let onconnect: ((event: { ports: MessagePort[] }) => void) | null;

beforeEach(async () => {
  vi.resetModules();
  await import('./shared-router');
  onconnect = (self as unknown as { onconnect: typeof onconnect }).onconnect;
});

function connect(tabId: string, claim = false): FakePort {
  const port = new FakePort();
  onconnect?.({ ports: [port as unknown as MessagePort] });
  port.send({ kind: 'hello', tabId });
  if (claim) {
    port.send({ kind: 'claim', tabId });
  }
  return port;
}

describe('shared router', () => {
  it('elects the claiming tab as leader', () => {
    const first = connect('tab-a', true);
    const second = connect('tab-b');

    expect(first.last()).toEqual({
      kind: 'role',
      leader: true,
      leaderTabId: 'tab-a',
    });
    expect(second.last()).toEqual({
      kind: 'role',
      leader: false,
      leaderTabId: 'tab-a',
    });
  });

  it('forwards a follower request to the leader only', () => {
    const leader = connect('tab-a', true);
    const follower = connect('tab-b');
    leader.messages.length = 0;

    follower.send({
      kind: 'request',
      tabId: 'tab-b',
      requestId: 7,
      request: { requestId: 7, userId: 'user-1', op: 'listGroups' },
    });

    expect(leader.messages).toEqual([
      {
        kind: 'request',
        tabId: 'tab-b',
        requestId: 7,
        request: { requestId: 7, userId: 'user-1', op: 'listGroups' },
      },
    ]);
    expect(follower.messages).toHaveLength(1);
  });
});

describe('shared router responses', () => {
  it('routes a leader response back to the requesting tab only', () => {
    const leader = connect('tab-a', true);
    const follower = connect('tab-b');
    const bystander = connect('tab-c');
    follower.messages.length = 0;
    bystander.messages.length = 0;

    leader.send({
      kind: 'response',
      tabId: 'tab-b',
      requestId: 7,
      response: { requestId: 7, ok: true, result: [] },
    });

    expect(follower.messages).toEqual([
      {
        kind: 'response',
        tabId: 'tab-b',
        requestId: 7,
        response: { requestId: 7, ok: true, result: [] },
      },
    ]);
    expect(bystander.messages).toHaveLength(0);
  });

  it('announces leader loss when the leader disconnects', () => {
    const leader = connect('tab-a', true);
    const follower = connect('tab-b');
    follower.messages.length = 0;

    leader.disconnect();

    expect(follower.last()).toEqual({
      kind: 'role',
      leader: false,
      leaderTabId: null,
    });

    follower.send({ kind: 'claim', tabId: 'tab-b' });
    expect(follower.last()).toEqual({
      kind: 'role',
      leader: true,
      leaderTabId: 'tab-b',
    });
  });

  it('queues a request until a leader connects', () => {
    const port = new FakePort();
    onconnect?.({ ports: [port as unknown as MessagePort] });

    port.send({
      kind: 'request',
      tabId: 'tab-x',
      requestId: 3,
      request: { requestId: 3, userId: 'user-1', op: 'listGroups' },
    });
    expect(port.messages).toHaveLength(0);

    const leader = connect('tab-a', true);

    expect(leader.messages).toContainEqual({
      kind: 'request',
      tabId: 'tab-x',
      requestId: 3,
      request: { requestId: 3, userId: 'user-1', op: 'listGroups' },
    });
  });
});
