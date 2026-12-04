export { MAX_SYNC_NOTES_PER_PUSH } from '@flashnotes/core';

// The default body-parser limit is 100kb, which a batch of long notes can
// exceed before the per-note validation ever runs. Sync pushes only changed
// notes, so a generous limit still keeps one request bounded.
export const SYNC_BODY_LIMIT = '2mb';
