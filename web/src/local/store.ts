import type { SyncNote } from '../api';
import type { Group, GroupWithCount, Note } from './notes-db';
import type {
  LocalOperation,
  RouterToTab,
  TabToRouter,
  WorkerRequest,
  WorkerResponse,
} from './protocol';
import {
  broadcastNotesChanged,
  notifyNotesChanged,
  setNotesChangedUserIdProvider,
} from './notes-changed';
import { PROTOCOL_PROBE_RESULT, STORAGE_UNAVAILABLE } from './protocol';

export type { Group, GroupWithCount, Note };

const BROWSER_DATABASE_ID = 'browser-local';

// The SAH pool can only live in a dedicated worker (SyncAccessHandles do
// not exist in SharedWorkerGlobalScope), and it exclusively locks its files,
// so exactly one tab may own it. A SharedWorker per origin routes every
// tab's requests to the leader tab — the first to connect — whose dedicated
// worker runs the database. Followers never touch OPFS themselves.
function makeTabId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

const tabId = makeTabId();

let currentUserId: string | null = null;
let resolveInitialUser: ((userId: string | null) => void) | null = null;
let initialUser: Promise<string | null> | null = new Promise((resolve) => {
  resolveInitialUser = resolve;
});
let shared: SharedWorker | null = null;
let worker: Worker | null = null;
let role: 'unknown' | 'leader' | 'follower' = 'unknown';
let leaderTabId: string | null = null;
let resolveRole: (() => void) | null = null;
let roleReady: Promise<void> = new Promise((resolve) => {
  resolveRole = resolve;
});
let mutationSync: ((noteId: string) => void) | null = null;
let nextRequestId = 1;
const pending = new Map<
  number,
  { resolve(value: unknown): void; reject(reason: unknown): void }
>();
// Leader only: dedicated-worker request id -> the tab that asked for it.
const forwarded = new Map<number, { tabId: string; requestId: number }>();

// Keep anonymous notes separate from account-specific local databases.
export function setLocalUser(userId: string | null): void {
  currentUserId = userId;
  resolveInitialUser?.(userId);
  resolveInitialUser = null;
  initialUser = null;
}

function storageError(): Error {
  return new Error(STORAGE_UNAVAILABLE);
}

// Marks rejections caused by the leader changing mid-flight, so idempotent
// reads can be retried under the new leader instead of stranding the page.
// Writes are never auto-retried: the old leader may have applied them.
function leaderChangedError(): Error {
  const error = new Error(STORAGE_UNAVAILABLE) as Error & {
    leaderChanged?: boolean;
  };
  error.leaderChanged = true;
  return error;
}

function wasLeaderChanged(cause: unknown): boolean {
  return (
    cause instanceof Error &&
    (cause as Error & { leaderChanged?: boolean }).leaderChanged === true
  );
}

const READ_OPERATIONS: ReadonlySet<LocalOperation['op']> = new Set([
  'listNotes',
  'listGroups',
  'readAllNotes',
  'readSyncNote',
]);
const MAX_LEADER_RETRIES = 3;

function rejectAllPending(cause: unknown): void {
  for (const entry of pending.values()) {
    entry.reject(cause);
  }
  pending.clear();
}

function settle(requestId: number, response: WorkerResponse): void {
  const entry = pending.get(requestId);
  if (!entry) {
    return;
  }

  pending.delete(requestId);
  if (response.ok) {
    entry.resolve(response.result);
  } else {
    entry.reject(new Error(response.error));
  }
}

function sendResponse(
  toTabId: string,
  requestId: number,
  response: WorkerResponse,
): void {
  if (toTabId === tabId) {
    settle(requestId, response);
    return;
  }

  const message: TabToRouter = {
    kind: 'response',
    tabId: toTabId,
    requestId,
    response,
  };
  try {
    shared?.port.postMessage(message);
  } catch {
    // The router is gone; the tab's own error handling reports it.
  }
}

// The dedicated worker died: fail our own calls the way the pre-router
// store did, and tell every follower waiting on us the same.
function failAll(): void {
  const cause = storageError();
  rejectAllPending(cause);
  for (const origin of forwarded.values()) {
    if (origin.tabId !== tabId) {
      sendResponse(origin.tabId, origin.requestId, {
        requestId: origin.requestId,
        ok: false,
        error: STORAGE_UNAVAILABLE,
      });
    }
  }
  forwarded.clear();
}

function receiveFromWorker(event: MessageEvent<WorkerResponse>): void {
  const response = event.data;
  const origin = forwarded.get(response.requestId);
  if (!origin) {
    return;
  }

  forwarded.delete(response.requestId);
  sendResponse(origin.tabId, origin.requestId, response);
}

function getWorker(): Worker {
  if (worker) {
    return worker;
  }

  try {
    const created = new Worker(new URL('./sqlite-worker.ts', import.meta.url), {
      type: 'module',
    });
    created.onmessage = receiveFromWorker;
    created.onerror = () => {
      failAll();
      worker = null;
    };
    worker = created;
    return created;
  } catch {
    throw storageError();
  }
}

// Sends one request (ours or a follower's) to the dedicated worker under a
// fresh worker-local id; the reply is routed back by receiveFromWorker.
function dispatchToWorker(
  originTabId: string,
  originRequestId: number,
  request: WorkerRequest,
): void {
  let active: Worker;
  try {
    active = getWorker();
  } catch {
    sendResponse(originTabId, originRequestId, {
      requestId: originRequestId,
      ok: false,
      error: STORAGE_UNAVAILABLE,
    });
    return;
  }

  const workerRequestId = nextRequestId;
  nextRequestId += 1;
  forwarded.set(workerRequestId, {
    tabId: originTabId,
    requestId: originRequestId,
  });

  try {
    active.postMessage({ ...request, requestId: workerRequestId });
  } catch {
    forwarded.delete(workerRequestId);
    worker = null;
    sendResponse(originTabId, originRequestId, {
      requestId: originRequestId,
      ok: false,
      error: STORAGE_UNAVAILABLE,
    });
  }
}

type RoleMessage = Extract<RouterToTab, { kind: 'role' }>;

function handleRole(message: RoleMessage): void {
  const previousLeader = leaderTabId;
  const wasRole = role;
  leaderTabId = message.leaderTabId;
  role = message.leader
    ? 'leader'
    : message.leaderTabId === null
      ? 'unknown'
      : 'follower';

  // Requests sent to the previous leader will never be answered. Reject
  // them (the caller can retry) instead of leaving them pending forever.
  const leaderChanged =
    previousLeader !== null && message.leaderTabId !== previousLeader;
  if (leaderChanged && wasRole === 'follower') {
    rejectAllPending(leaderChangedError());
  }
  if (message.leader && wasRole === 'follower') {
    rejectAllPending(leaderChangedError());
  }
  if (!message.leader && wasRole === 'leader') {
    // Deposed while alive: release the pool so the new leader can open
    // it. Followers reject through their own leader-changed path.
    worker?.terminate();
    worker = null;
    forwarded.clear();
  }

  if (message.leaderTabId !== null) {
    resolveRole?.();
  } else if (!hasLocks()) {
    // No Web Locks to arbitrate: the first tab to claim on a leaderless
    // router leads, and a follower claims when the leader disappears.
    postToRouter({ kind: 'claim', tabId });
  }
}

function onRouterMessage(event: MessageEvent<RouterToTab>): void {
  const message = event.data;

  if (message.kind === 'role') {
    handleRole(message);
    return;
  }

  if (message.kind === 'request') {
    if (role === 'leader') {
      dispatchToWorker(message.tabId, message.requestId, message.request);
    }
    return;
  }

  if (message.tabId === tabId) {
    settle(message.requestId, message.response);
  }
}

function hasLocks(): boolean {
  return typeof navigator !== 'undefined' && navigator.locks !== undefined;
}

function postToRouter(message: TabToRouter): void {
  try {
    shared?.port.postMessage(message);
  } catch {
    // The router is gone; the next call reconnects.
  }
}

// The Web Lock is the election: the browser grants it to one tab at a time
// and releases it deterministically when that tab closes or reloads, then
// grants it to the next waiter — no heartbeat can depose a throttled
// background tab. The holder claims leadership at the router.
function startElection(): void {
  if (!hasLocks()) {
    return;
  }

  navigator.locks
    .request('flashnotes-db-leader', { mode: 'exclusive' }, async () => {
      postToRouter({ kind: 'claim', tabId });
      await new Promise(() => {
        // Held for the life of the tab.
      });
    })
    .catch(() => {
      postToRouter({ kind: 'claim', tabId });
    });
}

// Connects to the router once. Without SharedWorker support this tab simply
// leads on its own — the pre-router behavior, lock contention included.
function ensureShared(): void {
  if (shared || role !== 'unknown') {
    return;
  }

  try {
    const created = new SharedWorker(
      new URL('./shared-router.ts', import.meta.url),
      { type: 'module' },
    );
    created.port.onmessage = onRouterMessage;
    created.onerror = () => {
      shared = null;
      role = 'unknown';
      leaderTabId = null;
      roleReady = new Promise((resolve) => {
        resolveRole = resolve;
      });
      worker?.terminate();
      worker = null;
      forwarded.clear();
      rejectAllPending(storageError());
    };
    shared = created;
    const hello: TabToRouter = { kind: 'hello', tabId };
    created.port.postMessage(hello);
    startElection();
  } catch {
    role = 'leader';
    leaderTabId = tabId;
    resolveRole?.();
  }
}

function callAs<T>(userId: string, operation: LocalOperation): Promise<T> {
  return callAsAttempt(userId, operation, 0);
}

function callAsAttempt<T>(
  userId: string,
  operation: LocalOperation,
  attempts: number,
): Promise<T> {
  ensureShared();

  if (role === 'unknown') {
    return roleReady.then(() => callAsAttempt(userId, operation, attempts));
  }

  const requestId = nextRequestId;
  nextRequestId += 1;
  const request: WorkerRequest = { ...operation, requestId, userId };

  const attempt = new Promise<T>((resolve, reject) => {
    if (role === 'leader') {
      pending.set(requestId, {
        resolve: (value) => resolve(value as T),
        reject,
      });
      dispatchToWorker(tabId, requestId, request);
      return;
    }

    if (!shared) {
      reject(storageError());
      return;
    }

    pending.set(requestId, { resolve: (value) => resolve(value as T), reject });
    try {
      const message: TabToRouter = {
        kind: 'request',
        tabId,
        requestId,
        request,
      };
      shared.port.postMessage(message);
    } catch {
      pending.delete(requestId);
      reject(storageError());
    }
  });

  if (role === 'leader' || !READ_OPERATIONS.has(operation.op)) {
    return attempt;
  }

  return attempt.catch((cause: unknown) => {
    if (wasLeaderChanged(cause) && attempts < MAX_LEADER_RETRIES) {
      return callAsAttempt(userId, operation, attempts + 1);
    }
    throw cause;
  });
}

function call<T>(operation: LocalOperation): Promise<T> {
  const resolvingUser = initialUser;
  if (resolvingUser) {
    return resolvingUser.then((userId) => callWithUser(operation, userId));
  }

  return callWithUser(operation, currentUserId);
}

function callWithUser<T>(
  operation: LocalOperation,
  localUserId: string | null,
): Promise<T> {
  return callAs(localUserId ?? BROWSER_DATABASE_ID, operation);
}

// The sync engine registers a fire-and-forget handler here; the store stays
// free of network code and only reports which note changed.
export function setMutationSync(
  handler: ((noteId: string) => void) | null,
): void {
  mutationSync = handler;
}

function notifyMutation(noteId: string): void {
  // The anonymous workspace never syncs.
  if (currentUserId !== null) {
    mutationSync?.(noteId);
  }
}

export { subscribeNotesChanged } from './notes-changed';

function databaseUserId(): string {
  return currentUserId ?? BROWSER_DATABASE_ID;
}

setNotesChangedUserIdProvider(databaseUserId);

export async function createNote(content: string): Promise<Note> {
  const note = await call<Note>({ op: 'createNote', content });
  notifyMutation(note.id);
  broadcastNotesChanged();
  return note;
}

export function listNotes(group: string): Promise<Note[]> {
  return call({ op: 'listNotes', group });
}

export async function updateNote(
  noteId: string,
  content: string,
): Promise<Note> {
  const note = await call<Note>({ op: 'updateNote', noteId, content });
  notifyMutation(note.id);
  broadcastNotesChanged();
  return note;
}

export async function deleteNote(noteId: string): Promise<void> {
  await call({ op: 'deleteNote', noteId });
  notifyMutation(noteId);
  broadcastNotesChanged();
}

export function listGroups(): Promise<GroupWithCount[]> {
  return call({ op: 'listGroups' });
}

export async function deleteGroup(groupId: string): Promise<void> {
  const noteIds = await call<string[]>({ op: 'deleteGroup', groupId });
  for (const noteId of noteIds) {
    notifyMutation(noteId);
  }
  broadcastNotesChanged();
}

export function readAllNotes(): Promise<SyncNote[]> {
  return call({ op: 'readAllNotes' });
}

export function readSyncNote(noteId: string): Promise<SyncNote | null> {
  return call({ op: 'readSyncNote', noteId });
}

export async function applyServerNotes(notes: SyncNote[]): Promise<void> {
  await call({ op: 'applyServerNotes', notes });
  notifyNotesChanged();
  broadcastNotesChanged();
}

// Addressed to a user directly, like the deletion flow needs: the account's
// local database is wiped before the store switches to the anonymous
// workspace, so the wipe must not depend on the current user.
export async function clearUserData(userId: string): Promise<void> {
  const probe: unknown = await callAs<unknown>(userId, {
    op: 'protocolProbe',
  });
  if (probe !== PROTOCOL_PROBE_RESULT) {
    // A legacy leader worker answers success without wiping (its switch
    // has no clearUserData case); refuse rather than delete the account
    // over a local copy that is still on the device.
    throw storageError();
  }
  await callAs(userId, { op: 'clearUserData' });
}
