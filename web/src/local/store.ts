import type { SyncNote } from '../api';
import type { Group, GroupWithCount, Note } from './notes-db';
import type { LocalOperation, WorkerRequest, WorkerResponse } from './protocol';
import { STORAGE_UNAVAILABLE } from './protocol';

export type { Group, GroupWithCount, Note };

const BROWSER_DATABASE_ID = 'browser-local';

let currentUserId: string | null = null;
let resolveInitialUser: ((userId: string | null) => void) | null = null;
let initialUser: Promise<string | null> | null = new Promise((resolve) => {
  resolveInitialUser = resolve;
});
let worker: SharedWorker | null = null;
let mutationSync: ((noteId: string) => void) | null = null;
let nextRequestId = 1;
const pending = new Map<
  number,
  { resolve(value: unknown): void; reject(reason: unknown): void }
>();

// Keep anonymous notes separate from account-specific local databases.
export function setLocalUser(userId: string | null): void {
  currentUserId = userId;
  resolveInitialUser?.(userId);
  resolveInitialUser = null;
  initialUser = null;
}

function failAll(cause: unknown): void {
  for (const entry of pending.values()) {
    entry.reject(cause);
  }
  pending.clear();
}

function receive(event: MessageEvent<WorkerResponse>): void {
  const response = event.data;
  const entry = pending.get(response.id);
  if (!entry) {
    return;
  }

  pending.delete(response.id);
  if (response.ok) {
    entry.resolve(response.result);
  } else {
    entry.reject(new Error(response.error));
  }
}

function getWorker(): SharedWorker {
  if (worker) {
    return worker;
  }

  try {
    const created = new SharedWorker(
      new URL('./sqlite-worker.ts', import.meta.url),
      { type: 'module' },
    );
    created.port.onmessage = receive;
    created.onerror = () => {
      failAll(new Error(STORAGE_UNAVAILABLE));
      worker = null;
    };
    worker = created;
    return created;
  } catch {
    throw new Error(STORAGE_UNAVAILABLE);
  }
}

function callAs<T>(userId: string, operation: LocalOperation): Promise<T> {
  let active: SharedWorker;
  try {
    active = getWorker();
  } catch (cause) {
    return Promise.reject(cause);
  }

  return new Promise<T>((resolve, reject) => {
    const id = nextRequestId;
    nextRequestId += 1;
    pending.set(id, { resolve: (value) => resolve(value as T), reject });

    try {
      const request: WorkerRequest = {
        ...operation,
        id,
        userId,
      };
      active.port.postMessage(request);
    } catch {
      pending.delete(id);
      worker = null;
      reject(new Error(STORAGE_UNAVAILABLE));
    }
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

export async function createNote(content: string): Promise<Note> {
  const note = await call<Note>({ op: 'createNote', content });
  notifyMutation(note.id);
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
  return note;
}

export async function deleteNote(noteId: string): Promise<void> {
  await call({ op: 'deleteNote', noteId });
  notifyMutation(noteId);
}

export function listGroups(): Promise<GroupWithCount[]> {
  return call({ op: 'listGroups' });
}

export async function deleteGroup(groupId: string): Promise<void> {
  const noteIds = await call<string[]>({ op: 'deleteGroup', groupId });
  for (const noteId of noteIds) {
    notifyMutation(noteId);
  }
}

export function readAllNotes(): Promise<SyncNote[]> {
  return call({ op: 'readAllNotes' });
}

export function readSyncNote(noteId: string): Promise<SyncNote | null> {
  return call({ op: 'readSyncNote', noteId });
}

export function applyServerNotes(notes: SyncNote[]): Promise<void> {
  return call({ op: 'applyServerNotes', notes });
}

// Both demo operations address a user directly: entry prepares the database
// before the auth provider has switched the store over, and sign-out clears it
// after the session is gone.
export function prepareDemoData(userId: string): Promise<void> {
  return callAs(userId, { op: 'prepareDemoData' });
}

export function clearDemoData(userId: string): Promise<void> {
  return callAs(userId, { op: 'clearDemoData' });
}
