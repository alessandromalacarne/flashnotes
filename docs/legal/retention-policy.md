# Retention and deletion policy — flashnotes hosted service

Effective: 14 December 2026. Controller: flashnotes. Privacy contact:
`flashnotes+devalesoficial@gmail.com`.

This document records what the current code actually retains, the retention
commitments published in `PRIVACY.md`, and the known gaps. Review when the
schema, sync behavior, infrastructure or privacy notice changes.

## Current implementation (verified in the codebase)

| Data | Location | Retention | Deletion mechanism |
| --- | --- | --- | --- |
| Account (`User`: id, normalised email, password hash, `isDemo`) | PostgreSQL `User` | While the account exists; demo row is a permanent shared account without personal data | `DELETE /auth/account` → `UsersRepository.deleteWithRelations` hard-deletes the user; `CredentialsService.deleteAccount` then calls `signOutEverywhere` |
| Legacy notes and groups (`Note`, `Group`) | PostgreSQL | While the account exists; individual notes/groups can be deleted earlier; orphan groups are removed with their last note | Explicit delete endpoints; account deletion deletes all rows in one transaction |
| Sync notes and state (`SyncNote`, `SyncState`) | PostgreSQL | Active notes while the account exists; `deletedAt` tombstones are kept while the account exists so deletions propagate across devices | `syncNote` rows cascade-delete when the `User` row is deleted; no separate tombstone expiry job |
| Sessions (`session:<id>`, `user:<userId>:sessions`) | Redis | 3 days idle TTL, 14 days absolute TTL (`AppModule` session config) | Sign-out deletes the session; account deletion calls `deleteUserSessions`; Redis expires keys by `expireAt` |
| Login backoff attempts (normalised email, failure count, timestamps) | API process memory (`LoginBackoffService`) | Until successful sign-in, eviction at 10,000 entries, or process restart | In-memory only; not persisted |
| Rate-limit counters | API process memory (`@nestjs/throttler`) | Per throttler TTL window (default 60 s) | In-memory expiry |
| Local browser notes (`web/src/local/sqlite-worker.ts`) | User device OPFS: `.flashnotes/<userId>/notes.sqlite3` | Until the user clears site data; demo database is wiped on demo sign-out | `clearDemoData` wipes demo only; **account deletion does not wipe the user's local database** |
| Theme and language preferences | User device `localStorage` | Until the user clears browser storage | User clears site data |
| Privacy contact messages | Gmail mailbox (Google LLC, USA) | For as long as needed to respond; no automatic deletion period is set | Operator deletes messages manually when no longer needed |
| Infrastructure access logs (nginx / OS) | Production server | Per operator server configuration; no fixed period set by this service | Operator configures rotation/expiry on the server; not configured in this repo |
| Backups (if the operator configures any) | Production backup storage | Per operator backup configuration; no fixed period set by this service | Operator must configure expiry, encryption and restore testing; no backup routine exists in this repo |
| Incident records | Operator-controlled | 5 years for accountability/legal defence, or longer if required | Operator retains with restricted access |

## Public notice wording on operator-controlled retention

`PRIVACY.md` section 7 deliberately states no fixed periods for the three
operator-controlled categories below, because none is configured in this
repository today. If the operator later configures a period on the production
server or mailbox, record it here, then tighten the public wording to match:

1. Infrastructure access logs (nginx log rotation or provider retention
   setting), except when preserved for an incident or legal obligation.
2. Privacy-channel messages (Gmail mailbox deletion process).
3. Backups (expiry, encryption, and inclusion in the deletion/restore
   procedure if introduced).

## Known gaps and follow-ups

- **Local OPFS database on account deletion**: `web/src/auth/AuthProvider.tsx`
  clears only React state; it does not call `clearDatabase` for the deleted
  account. `PRIVACY.md` discloses this accurately and instructs users to clear
  site data. Recommended follow-up (scope C): wipe the user's local database on
  account deletion and add a regression test.
- **Sync tombstones**: `SyncNote.deletedAt` rows are retained until account
  deletion. For data minimisation, add a scheduled purge (for example 90 days
  after `deletedAt`), then update the public notice to state the shorter
  period.
- **Rights requests / export**: no user-facing export or email-change endpoint
  exists yet; handle requests manually as described in
  [`data-subject-requests.md`](./data-subject-requests.md) until the follow-up
  technical work lands.
- **No automated anonymisation route**: erasure is done by hard delete or
  account deletion. If a request requires anonymisation or blocking, handle it
  operationally and record the outcome.

## Review

Review annually and whenever a new data category, integration, provider,
retention period or schema change is introduced.
