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
  seedDemoData,
  updateNote,
} from './notes-db';
import { applyServerNotes, readAllNotes, readSyncNote } from './sync-db';
import type { WorkerRequest } from './protocol';
import { STORAGE_UNAVAILABLE } from './protocol';

// One SharedWorker instance serves every tab of the origin, so a single
// client owns the OPFS SAH pool and the tabs never fight over its locks.
const scope = self as unknown as {
  onconnect: ((event: { ports: [MessagePort] }) => void) | null;
};

let sqlite: Promise<Sqlite3Static> | null = null;
const databases = new Map<string, Promise<LocalDatabase>>();
const pools = new Map<string, Promise<SAHPoolUtil>>();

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

async function handle(request: WorkerRequest): Promise<unknown> {
  if (request.op === 'clearDemoData') {
    await clearDatabase(request.userId);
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
    case 'prepareDemoData':
      seedDemoData(db);
      return undefined;
  }
}

function failure(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

scope.onconnect = (event) => {
  const port = event.ports[0]!;

  port.onmessage = (message: MessageEvent<WorkerRequest>) => {
    const request = message.data;

    handle(request)
      .then((result) => {
        port.postMessage({ id: request.id, ok: true, result });
      })
      .catch((cause: unknown) => {
        port.postMessage({ id: request.id, ok: false, error: failure(cause) });
      });
  };
};
