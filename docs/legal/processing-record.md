# Records of processing activities (ROPA / registro das operações)

Effective: 14 December 2026. Controller: flashnotes. Privacy / DPO contact:
`flashnotes+devalesoficial@gmail.com`.

Based on LGPD art. 37 and ANPD guidance. Update on any new feature, provider,
legal basis or retention change.

## Controller and scope

- **Controller**: flashnotes project, operating the hosted service at
  `https://flashnotes.app`.
- **DPO / privacy channel**: `flashnotes+devalesoficial@gmail.com` (same
  channel; small-scale-agent simplification may apply, confirm eligibility).
- **Scope**: hosted instance only; self-hosters are separate controllers.
- **Data subjects**: registered users, anonymous local-workspace visitors (data
  stays on device), users contacting the privacy channel, demo visitors (no
  server notes; shared demo session only).
- **No sensitive data requested**; notes may contain data the user chooses to
  write (user responsibility).
- **No automated decisions, profiling or advertising.**

## Processing activities

| # | Activity | Personal data | Purpose | Legal basis (LGPD art. 7) | Storage / recipients | Retention | Security measures |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Account registration, sign-in and profile | Email (normalised), password hash, user id, `isDemo` | Create/authenticate account, show account email | Contract performance (V) | PostgreSQL in Brazil | Until account deletion (hard delete) | Scrypt hashing, rate limits, login lockout, HTTPS, `select` without `passwordHash` |
| 2 | Notes, groups and device sync | Note text, group names, ids, timestamps, deletion markers | Save and sync user content across devices | Contract performance (V) | PostgreSQL in Brazil; local OPFS SQLite on user device | While account exists; tombstones until account deletion; deleted note hard-deleted; account deletion cascades; local copy wiped on account deletion | Per-user scoping, authenticated routes, body limits, validation |
| 3 | Local anonymous workspace and demo mode | Notes, groups, theme/language preferences on device; demo session user id in Redis | Offline/local use and public demo | Contract/legitimate interest for session; local data stays on device (not received by server) | Browser OPFS and `localStorage`; Redis only for demo session | Device storage until user clears it; demo database wiped on sign-out; demo session TTL 3d/14d | Browser sandbox, demo API rejects sync, shared demo has no personal notes on server |
| 4 | Sessions and authentication state | Session id, user id, timestamps, expiry | Keep user signed in | Contract performance (V) / security legitimate interest (IX) | Redis in Brazil; cookie (`sid` / `__Host-sid`) | 3 days idle / 14 days absolute; revoked on sign-out and account deletion | HttpOnly, SameSite=Lax, Secure in production, CSRF protection, TTL |
| 5 | Security and abuse prevention | Login attempt email, failure count, block time; rate-limit counters; infrastructure access logs (IP, time, user agent) | Protect accounts and service from abuse/fraud | Legitimate interest (IX); legal obligation where applicable | API memory; production nginx/OS logs in Brazil | Memory until success/restart/TTL; logs per operator server configuration; no fixed period set by this service | Throttling, progressive lockout, security headers, scoped sudo, no inbound SSH |
| 6 | Data subject requests and privacy contact | Email address, message content, request metadata | Respond to rights requests and comply with LGPD | Legal obligation (II) / legitimate interest for defence | Gmail mailbox (Google LLC, USA) — international transfer under art. 33 and provider safeguards | Needed to respond; deleted manually when no longer needed, subject to legal obligation | Access restricted to controller; no passwords requested; user advised not to send sensitive data |
| 7 | Backups (if configured by operator) | Copies of the above database data | Recovery from failure | Contract/legitimate interest / legal obligation as applicable | Operator backup storage (must be encrypted) | Per operator backup configuration; not configured in repo — operator must verify/implement | Encryption, access control, restore test, expiry |

## International transfer

- Production application data is hosted in Brazil.
- Only the privacy contact channel uses a foreign provider: Gmail/Google LLC
  (USA). Messages sent to it may be processed abroad under art. 33 and the
  provider contractual safeguards; this is disclosed in `PRIVACY.md`.
- GitHub is used only to distribute release artifacts (code), not user data.

## Data subject rights

See [`data-subject-requests.md`](./data-subject-requests.md). Contact channel:
`flashnotes+devalesoficial@gmail.com`.

## Review

Review this record annually and whenever processing, providers, legal bases
or retention change.
