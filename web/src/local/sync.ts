import { pushSync } from '../api';
import {
  applyServerNotes,
  migrateLegacyUser,
  readAllNotes,
  readSyncNote,
  setLinkedUser,
  setMutationSync,
} from './store';
import { MAX_SYNC_NOTES_PER_PUSH } from '@flashnotes/core';
import type { SyncNote } from './protocol';

// A sync session token. sync.ts owns which session is current, so async
// continuations (migration, initial batches, mutation pushes) can tell
// whether signing out or switching accounts superseded them.
export interface SyncSession {
  readonly userId: string;
  isCurrent(): boolean;
}

let currentSession: SyncSession | null = null;
// The session whose mutations sync. Set only once startSync has upgraded
// the legacy database, so changes made during the upgrade are swept into
// the initial sync instead of being pushed individually.
let activeSession: SyncSession | null = null;

let statusListener: ((failed: boolean) => void) | null = null;

// Reports each push outcome so the shell can surface a failed sync instead
// of letting it fail silently.
export function setSyncStatusListener(
  listener: ((failed: boolean) => void) | null,
): void {
  statusListener = listener;
}

// Starts a session for the signed-in user, superseding any current one.
// Signing in only turns sync on; local notes stay in the one local database.
export function createSyncSession(userId: string): SyncSession {
  const session: SyncSession = {
    userId,
    isCurrent: () => currentSession === session,
  };
  currentSession = session;
  activeSession = null;
  setMutationSync((noteId) => {
    void pushChangedNote(noteId).catch(() => undefined);
  });
  return session;
}

// Ends a session. Passing the session ends it only if it is still current,
// so effect cleanup after an account switch must not kill the new session;
// passing null ends whatever session is current (sign-out).
export function endSyncSession(session: SyncSession | null): void {
  if (session !== null && currentSession !== session) {
    return;
  }
  currentSession = null;
  activeSession = null;
  setLinkedUser(null);
}

// Starts syncing for a session: upgrades any legacy per-account database
// file into the local one, then merges with the server. A failed migration
// is logged with its cause and surfaced through onMigrationFailed — never
// swallowed: the shell shows it, and because the legacy pool is wiped only
// after a successful merge, the next sign-in retries it. Syncing the main
// database still proceeds, so a broken legacy pool does not block the
// notes already in the local store.
export async function startSync(
  session: SyncSession,
  callbacks: { onMigrationFailed: (failed: boolean) => void },
): Promise<void> {
  try {
    await migrateLegacyUser(session.userId);
    if (session.isCurrent()) {
      callbacks.onMigrationFailed(false);
    }
  } catch (cause) {
    console.error('Could not migrate the legacy local database', cause);
    if (session.isCurrent()) {
      callbacks.onMigrationFailed(true);
    }
  }
  // Signing out (or switching accounts) while the migration was running
  // supersedes this start-up: linking now would re-enable sync for a
  // session that is already gone.
  if (!session.isCurrent()) {
    return;
  }
  activeSession = session;
  setLinkedUser(session.userId);
  try {
    await initialSync(session);
  } catch (cause) {
    // Read and push failures are already reported through the sync status
    // listener; log the cause so the failure is diagnosable, then stop.
    console.error('Initial sync failed', cause);
  }
}

// Pushes the whole local database (tombstones included) in bounded batches and
// applies each merged response, so one call both uploads local changes and
// downloads everything the other devices have. Errors propagate to the
// caller and are reported through the sync status listener, so a failed
// sync surfaces in the UI instead of failing silently. Ending the session
// stops the remaining batches and suppresses late reports.
export async function initialSync(session: SyncSession): Promise<void> {
  let local: SyncNote[];
  try {
    local = await readAllNotes();
  } catch (cause) {
    if (session.isCurrent()) {
      statusListener?.(true);
    }
    throw cause;
  }

  for (let start = 0; start < local.length; start += MAX_SYNC_NOTES_PER_PUSH) {
    if (!session.isCurrent()) {
      return;
    }
    await pushAndApply(
      local.slice(start, start + MAX_SYNC_NOTES_PER_PUSH),
      session,
    );
  }

  if (local.length === 0 && session.isCurrent()) {
    await pushAndApply([], session);
  }
}

// Fires after every local mutation: one note in, the merged state back.
export async function syncNoteChange(note: SyncNote): Promise<void> {
  await pushAndApply([note], activeSession);
}

async function pushChangedNote(noteId: string): Promise<void> {
  const session = activeSession;
  if (session === null) {
    return;
  }

  const note = await readSyncNote(noteId);
  if (note !== null) {
    await pushAndApply([note], session);
  }
}

async function pushAndApply(
  notes: SyncNote[],
  session: SyncSession | null,
): Promise<void> {
  try {
    const state = await pushSync(notes);
    await applyServerNotes(state.notes);
    if (session?.isCurrent()) {
      statusListener?.(false);
    }
  } catch (cause) {
    // An outcome that lands after sign-out must not raise (or clear) the
    // banner for a signed-out session; the provider already cleared it.
    if (session?.isCurrent()) {
      statusListener?.(true);
    }
    throw cause;
  }
}
