import type { RouterToTab, TabToRouter } from './protocol';

// Pure message router: one SharedWorker per origin, no storage. The tab
// holding the Web Lock leads and owns the database (its dedicated worker
// holds the OPFS SAH pool, which SharedWorkers cannot use —
// SyncAccessHandles only exist in DedicatedWorkerGlobalScope). Followers
// relay requests here; the leader's replies are routed back to the
// requesting tab only.
//
// The lock is the election: the browser releases it deterministically when
// the holding tab closes or reloads, and grants it to the next waiter —
// no heartbeat can false-depose a backgrounded (throttled) leader tab.
const scope = self as unknown as {
  onconnect: ((event: { ports: [MessagePort] }) => void) | null;
};

interface Endpoint {
  port: MessagePort;
  tabId: string | null;
}

const endpoints: Endpoint[] = [];
const queued: TabToRouter[] = [];
let leader: Endpoint | null = null;

function flushQueue(): void {
  if (leader === null) {
    return;
  }
  while (queued.length > 0) {
    const message = queued.shift()!;
    if (message.kind === 'request') {
      leader.port.postMessage({
        kind: 'request',
        tabId: message.tabId,
        requestId: message.requestId,
        request: message.request,
      } satisfies RouterToTab);
    }
  }
}

function sendRole(endpoint: Endpoint): void {
  const message: RouterToTab = {
    kind: 'role',
    leader: endpoint === leader,
    leaderTabId: leader?.tabId ?? null,
  };
  endpoint.port.postMessage(message);
}

function broadcastRoles(): void {
  for (const endpoint of endpoints) {
    if (endpoint.tabId !== null) {
      sendRole(endpoint);
    }
  }
}

function remove(endpoint: Endpoint): void {
  const index = endpoints.indexOf(endpoint);
  if (index >= 0) {
    endpoints.splice(index, 1);
  }
  if (leader === endpoint) {
    leader = null;
    broadcastRoles();
  }
}

scope.onconnect = (event) => {
  const port = event.ports[0]!;
  const endpoint: Endpoint = { port, tabId: null };
  endpoints.push(endpoint);

  port.onmessage = (message: MessageEvent<TabToRouter>) => {
    const data = message.data;

    if (data.kind === 'hello') {
      endpoint.tabId = data.tabId;
      sendRole(endpoint);
      flushQueue();
      return;
    }

    if (data.kind === 'claim') {
      leader = endpoint;
      broadcastRoles();
      flushQueue();
      return;
    }

    if (data.kind === 'request') {
      if (leader !== null && leader !== endpoint) {
        const forwarded: RouterToTab = {
          kind: 'request',
          tabId: data.tabId,
          requestId: data.requestId,
          request: data.request,
        };
        leader.port.postMessage(forwarded);
      } else if (leader === null) {
        // No leader right now: hold the request until a claim lands
        // instead of dropping it on a dead port.
        queued.push(data);
      }
      return;
    }

    const target = endpoints.find((entry) => entry.tabId === data.tabId);
    target?.port.postMessage({
      kind: 'response',
      tabId: data.tabId,
      requestId: data.requestId,
      response: data.response,
    } satisfies RouterToTab);
  };

  port.addEventListener('close', () => remove(endpoint));
};
