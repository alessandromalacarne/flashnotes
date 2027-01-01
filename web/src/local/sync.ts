import { pushSync } from '../api';
import {
  applyServerNotes,
  readAllNotes,
  readSyncNote,
  setMutationSync,
} from './store';
import { MAX_SYNC_NOTES_PER_PUSH } from '@flashnotes/core';
import type { SyncNote } from './protocol';

// Sync only runs while a user is signed in: signed-out notes never leave
// the browser.
let enabled = false;

let statusListener: ((failed: boolean) => void) | null = null;

// Reports each push outcome so the shell can surface a failed sync instead
// of letting it fail silently.
export function setSyncStatusListener(
  listener: ((failed: boolean) => void) | null,
): void {
  statusListener = listener;
}

// Pushes the whole local database (tombstones included) in bounded batches and
// applies each merged response, so one call both uploads local changes and
// downloads everything the other devices have. Errors propagate to the
// caller and are reported through the sync status listener, so a failed
// sync surfaces in the UI instead of failing silently. Signing out disables
// sync, which stops the remaining batches and suppresses late reports.
export async function initialSync(
  isCurrent: () => boolean = () => true,
): Promise<void> {
  let local: SyncNote[];
  try {
    local = await readAllNotes();
  } catch (cause) {
    if (isCurrent()) {
      statusListener?.(true);
    }
    throw cause;
  }

  for (let start = 0; start < local.length; start += MAX_SYNC_NOTES_PER_PUSH) {
    if (!isCurrent()) {
      return;
    }
    await pushAndApply(
      local.slice(start, start + MAX_SYNC_NOTES_PER_PUSH),
      isCurrent,
    );
  }

  if (local.length === 0 && isCurrent()) {
    await pushAndApply([], isCurrent);
  }
}

// Fires after every local mutation: one note in, the merged state back.
export async function syncNoteChange(note: SyncNote): Promise<void> {
  await pushAndApply([note]);
}

export function enableSync(): void {
  enabled = true;
  setMutationSync((noteId) => {
    void pushChangedNote(noteId).catch(() => undefined);
  });
}

export function disableSync(): void {
  enabled = false;
}

async function pushChangedNote(noteId: string): Promise<void> {
  if (!enabled) {
    return;
  }

  const note = await readSyncNote(noteId);
  if (note !== null) {
    await syncNoteChange(note);
  }
}

async function pushAndApply(
  notes: SyncNote[],
  isCurrent: () => boolean = () => enabled,
): Promise<void> {
  try {
    const state = await pushSync(notes);
    await applyServerNotes(state.notes);
    if (isCurrent()) {
      statusListener?.(false);
    }
  } catch (cause) {
    // An outcome that lands after sign-out must not raise (or clear) the
    // banner for a signed-out session; the provider already cleared it.
    if (isCurrent()) {
      statusListener?.(true);
    }
    throw cause;
  }
}
