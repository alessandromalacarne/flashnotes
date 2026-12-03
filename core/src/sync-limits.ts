// A sync push carries already-parsed notes; the cap bounds one batch so a
// device replaying a large local database cannot stall the server.
export const MAX_SYNC_NOTES_PER_PUSH = 500;
