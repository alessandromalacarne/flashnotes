import sqlite3InitModule, {
  type SAHPoolUtil,
  type Sqlite3Static,
} from '@sqlite.org/sqlite-wasm';
import wasmUrl from '@sqlite.org/sqlite-wasm/sqlite3.wasm?url';
import { migrate, sqliteDatabase, type LocalDatabase } from './database';
import {
  createNote,
  deleteGroup,
  deleteNote,
  listGroups,
  listNotes,
  updateNote,
} from './notes-db';
import { applyServerNotes, readAllNotes, readSyncNote } from './sync-db';
import type { WorkerRequest, WorkerResponse } from './protocol';
import { PROTOCOL_PROBE_RESULT, STORAGE_UNAVAILABLE } from './protocol';

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage(message: WorkerResponse): void;
};

// The one local database every operation targets; also the legacy anonymous
// pool's id, so anonymous notes need no migration.
const BROWSER_DATABASE_ID = 'browser-local';

let sqlite: Promise<Sqlite3Static> | null = null;
const databases = new Map<string, Promise<LocalDatabase>>();
const pools = new Map<string, Promise<SAHPoolUtil>>();
const userQueues = new Map<string, Promise<void>>();

function loadSqlite(): Promise<Sqlite3Static> {
  sqlite ??= (
    sqlite3InitModule as (options?: {
      locateFile?: (file: string) => string;
    }) => Promise<Sqlite3Static>
  )({ locateFile: () => wasmUrl });
  return sqlite;
}

function segment(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function poolFor(userId: string): Promise<SAHPoolUtil> {
  let opening = pools.get(userId);
  if (!opening) {
    opening = loadSqlite().then((module) =>
      module.installOpfsSAHPoolVfs({
        name: `flashnotes-${segment(userId)}`,
        directory: `.flashnotes/${segment(userId)}`,
      }),
    );
    pools.set(userId, opening);
  }
  return opening;
}

async function openDatabase(userId: string): Promise<LocalDatabase> {
  try {
    const pool = await poolFor(userId);
    const local = sqliteDatabase(new pool.OpfsSAHPoolDb('notes.sqlite3'));
    migrate(local);
    return local;
  } catch (cause) {
    pools.delete(userId);
    console.error('Could not open the local notes database', cause);
    throw new Error(STORAGE_UNAVAILABLE);
  }
}

function databaseFor(userId: string): Promise<LocalDatabase> {
  let opening = databases.get(userId);
  if (!opening) {
    opening = openDatabase(userId);
    databases.set(userId, opening);
  }
  return opening;
}

// Serializes one user's operations so a wipe cannot interleave with a
// same-user read or write that would reopen the pool being cleared.
// Other users keep running in parallel: their pools are independent files.
function enqueueForUser<T>(userId: string, work: () => Promise<T>): Promise<T> {
  const previous = userQueues.get(userId) ?? Promise.resolve();
  const current = previous.then(work);
  const tail = current.then(
    () => undefined,
    () => undefined,
  );
  userQueues.set(userId, tail);
  void tail.then(() => {
    if (userQueues.get(userId) === tail) {
      userQueues.delete(userId);
    }
  });
  return current;
}

async function clearDatabase(userId: string): Promise<void> {
  const opening = databases.get(userId);
  databases.delete(userId);
  if (opening) {
    try {
      (await opening).close();
    } catch {
      // The open failed or the handle is already gone; wiping the pool below
      // still removes whatever reached disk.
    }
  }

  try {
    const pool = await poolFor(userId);
    pools.delete(userId);
    await pool.wipeFiles();
  } catch (cause) {
    pools.delete(userId);
    console.error('Could not remove the local notes database', cause);
    throw new Error(STORAGE_UNAVAILABLE);
  }
}

// A legacy per-account pool exists only if its directory was ever created;
// opening a missing one would fabricate an empty database just to wipe it.
async function poolExists(userId: string): Promise<boolean> {
  try {
    const root = await navigator.storage.getDirectory();
    const pools = await root.getDirectoryHandle('.flashnotes');
    await pools.getDirectoryHandle(segment(userId));
    return true;
  } catch {
    return false;
  }
}

// Pre-refactor builds kept one database file per account. Merge the signing
// in account's file into the single local database (last-write-wins, the
// same rule sync applies), then wipe the legacy pool so it runs once.
async function migrateLegacyUser(legacyUserId: string): Promise<void> {
  if (legacyUserId === BROWSER_DATABASE_ID) {
    return;
  }
  if (!(await poolExists(legacyUserId))) {
    return;
  }

  const legacy = await databaseFor(legacyUserId);
  const notes = readAllNotes(legacy);
  const main = await databaseFor(BROWSER_DATABASE_ID);
  applyServerNotes(main, notes);
  await clearDatabase(legacyUserId);
}

async function handle(request: WorkerRequest): Promise<unknown> {
  return enqueueForUser(request.userId, () => handleRequest(request));
}

async function handleRequest(request: WorkerRequest): Promise<unknown> {
  if (request.op === 'protocolProbe') {
    return PROTOCOL_PROBE_RESULT;
  }

  if (request.op === 'clearUserData') {
    await clearDatabase(request.userId);
    return undefined;
  }

  if (request.op === 'migrateLegacyUser') {
    await migrateLegacyUser(request.legacyUserId);
    return undefined;
  }

  const db = await databaseFor(request.userId);

  switch (request.op) {
    case 'createNote':
      return createNote(db, request.content);
    case 'listNotes':
      return listNotes(db, request.group);
    case 'updateNote':
      return updateNote(db, request.noteId, request.content);
    case 'deleteNote':
      deleteNote(db, request.noteId);
      return undefined;
    case 'listGroups':
      return listGroups(db);
    case 'deleteGroup':
      return deleteGroup(db, request.groupId);
    case 'readAllNotes':
      return readAllNotes(db);
    case 'readSyncNote':
      return readSyncNote(db, request.noteId);
    case 'applyServerNotes':
      applyServerNotes(db, request.notes);
      return undefined;
    default:
      throw new Error('Unknown local operation');
  }
}

function failure(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

scope.onmessage = (event) => {
  const request = event.data;

  handle(request)
    .then((result) => {
      scope.postMessage({ requestId: request.requestId, ok: true, result });
    })
    .catch((cause: unknown) => {
      scope.postMessage({
        requestId: request.requestId,
        ok: false,
        error: failure(cause),
      });
    });
};
