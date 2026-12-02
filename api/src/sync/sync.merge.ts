import type { SyncNote } from './sync.types.js';

export interface MergeResult {
  notes: SyncNote[];
  changed: SyncNote[];
}

// Last-write-wins per note. A tombstone outranks a live copy at the same
// timestamp, and the remaining tie is broken by the note's canonical text so
// two devices that merge the same pair in opposite orders still converge.
export function mergeNotes(
  current: SyncNote[],
  incoming: SyncNote[],
): MergeResult {
  const byId = new Map(current.map((note) => [note.id, note]));
  const changed: SyncNote[] = [];

  for (const candidate of incoming) {
    const stored = byId.get(candidate.id);

    if (!stored) {
      byId.set(candidate.id, candidate);
      changed.push(candidate);
      continue;
    }

    const winner = compareNotes(stored, candidate) > 0 ? candidate : stored;
    const merged: SyncNote = {
      ...winner,
      createdAt: earliest(stored.createdAt, candidate.createdAt),
    };

    byId.set(merged.id, merged);
    if (!sameNote(merged, stored)) {
      changed.push(merged);
    }
  }

  return { notes: sortNotes([...byId.values()]), changed };
}

// The sync API returns notes newest first; keep that rule in one place so a
// read and a push cannot answer with different orders.
export function sortNotes(notes: SyncNote[]): SyncNote[] {
  return [...notes].sort(byNewest);
}

// Positive when `right` wins.
function compareNotes(left: SyncNote, right: SyncNote): number {
  const time = right.updatedAt.getTime() - left.updatedAt.getTime();
  if (time !== 0) {
    return time;
  }

  const deletion =
    Number(right.deletedAt !== null) - Number(left.deletedAt !== null);
  if (deletion !== 0) {
    return deletion;
  }

  const leftText = canonicalText(left);
  const rightText = canonicalText(right);
  if (leftText === rightText) {
    return 0;
  }
  return rightText > leftText ? 1 : -1;
}

function canonicalText(note: SyncNote): string {
  return JSON.stringify([
    note.content,
    note.groups,
    note.createdAt.toISOString(),
    note.deletedAt?.toISOString() ?? null,
  ]);
}

function earliest(left: Date, right: Date): Date {
  return left.getTime() <= right.getTime() ? left : right;
}

function sameNote(left: SyncNote, right: SyncNote): boolean {
  return (
    left.id === right.id &&
    left.content === right.content &&
    sameGroups(left.groups, right.groups) &&
    left.createdAt.getTime() === right.createdAt.getTime() &&
    left.updatedAt.getTime() === right.updatedAt.getTime() &&
    left.deletedAt?.getTime() === right.deletedAt?.getTime()
  );
}

function sameGroups(left: string[], right: string[]): boolean {
  return (
    left.length === right.length &&
    left.every((group, index) => group === right[index])
  );
}

function byNewest(left: SyncNote, right: SyncNote): number {
  const time = right.createdAt.getTime() - left.createdAt.getTime();
  if (time !== 0) {
    return time;
  }
  if (left.id === right.id) {
    return 0;
  }
  return right.id > left.id ? 1 : -1;
}
