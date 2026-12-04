import type { LocalDatabase } from './database';
import type { SyncNote } from './protocol';
import { linkGroups } from './notes-db';

// Every local note that can travel to the server: live notes and tombstones.
export function readAllNotes(db: LocalDatabase): SyncNote[] {
  const rows = db.all(
    `SELECT id, content, created_at,
            COALESCE(updated_at, created_at) AS updated_at,
            deleted_at
     FROM notes
     ORDER BY created_at DESC, id DESC`,
  );
  if (rows.length === 0) {
    return [];
  }

  const placeholders = rows.map(() => '?').join(', ');
  const groupRows = db.all(
    `SELECT note_groups.note_id, groups.name
     FROM note_groups
     JOIN groups ON groups.id = note_groups.group_id
     WHERE note_groups.note_id IN (${placeholders})
     ORDER BY groups.name ASC`,
    rows.map((row) => String(row[0])),
  );
  const groupsByNote = new Map<string, string[]>();
  for (const row of groupRows) {
    const noteId = String(row[0]);
    const names = groupsByNote.get(noteId) ?? [];
    names.push(String(row[1]));
    groupsByNote.set(noteId, names);
  }

  return rows.map((row) => ({
    id: String(row[0]),
    content: String(row[1]),
    groups: groupsByNote.get(String(row[0])) ?? [],
    createdAt: String(row[2]),
    updatedAt: String(row[3]),
    deletedAt: row[4] === null ? null : String(row[4]),
  }));
}

// Reads one note as a syncable payload, tombstones included: a delete push
// still carries the note's content, which the server validates.
export function readSyncNote(
  db: LocalDatabase,
  noteId: string,
): SyncNote | null {
  const [row] = db.all(
    `SELECT id, content, created_at,
            COALESCE(updated_at, created_at) AS updated_at,
            deleted_at
     FROM notes
     WHERE id = ?`,
    [noteId],
  );
  if (!row) {
    return null;
  }

  const names = db
    .all(
      `SELECT groups.name
       FROM note_groups
       JOIN groups ON groups.id = note_groups.group_id
       WHERE note_groups.note_id = ?
       ORDER BY groups.name ASC`,
      [noteId],
    )
    .map((row) => String(row[0]));

  return {
    id: String(row[0]),
    content: String(row[1]),
    groups: names,
    createdAt: String(row[2]),
    updatedAt: String(row[3]),
    deletedAt: row[4] === null ? null : String(row[4]),
  };
}

// The push response is the server's merged state, already resolved by the
// server's tie-break (tombstone, then canonical text), so a server copy at
// the same timestamp is applied as-is. Only a strictly older server copy
// is ignored.
export function applyServerNotes(db: LocalDatabase, notes: SyncNote[]): void {
  db.transaction(() => {
    for (const note of notes) {
      const [row] = db.all(
        'SELECT COALESCE(updated_at, created_at) FROM notes WHERE id = ?',
        [note.id],
      );

      if (row && note.updatedAt < String(row[0])) {
        continue;
      }

      applyNote(db, note);
    }
  });
}

function applyNote(db: LocalDatabase, note: SyncNote): void {
  db.run(
    `INSERT INTO notes (id, content, created_at, updated_at, deleted_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       content = excluded.content,
       created_at = excluded.created_at,
       updated_at = excluded.updated_at,
       deleted_at = excluded.deleted_at`,
    [note.id, note.content, note.createdAt, note.updatedAt, note.deletedAt],
  );
  db.run('DELETE FROM note_groups WHERE note_id = ?', [note.id]);
  linkGroups(db, note.id, note.groups);
}
