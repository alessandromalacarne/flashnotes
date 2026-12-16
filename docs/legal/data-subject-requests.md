# Data subject requests procedure — flashnotes hosted service

Effective: 14 December 2026. Controller: flashnotes. Privacy / DPO contact:
`flashnotes+devalesoficial@gmail.com`.

## Intake and verification

1. Receive the request at `flashnotes+devalesoficial@gmail.com` (the DPO
   channel). Do not require the data subject to use any other form.
2. Log it in the request register (below): date, requester email, right
   requested, identity-verification method, owner, status and due date.
3. Verify identity using the **account's registered email** whenever the request
   concerns account data. Reply/compare from/to that mailbox; never ask for the
   password. For a request from a different email, ask for verification before
   disclosing or changing data; do not reveal account existence to
   unauthenticated third parties.
4. Acknowledge receipt and give a response deadline. Confirmation and access
   must be answered within **15 days** from the request (LGPD art. 19); handle
   other rights within the applicable legal/ANPD deadlines. If more time is
   legitimately needed, explain why and give a date.

## Rights and handling steps

| Right (LGPD art. 18) | How to fulfil in the current system |
| --- | --- |
| Confirmation and access | Verify identity; export the user's `User` (id, email, `isDemo`), `SyncNote` and legacy `Note`/`Group` records from PostgreSQL (exclude `passwordHash`) and send in a secure format |
| Correction | Email is the account identifier and has no in-app edit endpoint: update the normalised email in `User` manually after verification (check uniqueness), or guide the user to delete and recreate if they prefer. Notes/groups can be edited in the app |
| Anonymisation, blocking or elimination | Deletion: guide/confirm account deletion in Account → delete account (`DELETE /auth/account`), which hard-deletes server rows and revokes sessions. For blocking (legal dispute/investigation), restrict access operationally and record. No automated anonymisation route exists |
| Portability | Provide an explicit export (JSON or CSV) of the user's notes, groups and timestamps; no self-service export endpoint exists yet — handle via database export with access controls, then deliver through a secure channel |
| Information on sharing/transfer | Refer to `PRIVACY.md` sections 6 and 7; confirm Brazil hosting and Gmail/Google transfer for the contact channel |
| Revocation of consent | Core service does not rely on consent; if future consent-based processing is added, record and support revocation |
| Automated decisions (art. 20) | None exist; reply that there are no automated decisions |

## Local browser copy

Account deletion removes server data and wipes the user's local OPFS SQLite
database in the browser that initiated the deletion; if the local copy cannot
be removed, the account is not deleted. Copies in other browsers or devices
are not reachable from that browser: tell the requester to clear
`flashnotes.app` site data there (or use a private window if needed) to remove
those copies. `PRIVACY.md` section 7 describes this behavior.

## Escalation and complaints

- The requester may complain to ANPD: https://www.gov.br/anpd.
- Escalate legal disputes or threats to the controller; preserve relevant
  records for legal defence.
- If a request reveals a security incident, start
  [`incident-response.md`](./incident-response.md) immediately.

## Request register template

| Field | Content |
| --- | --- |
| Request ID | |
| Received at (UTC) | |
| Requester email | |
| Rights requested | |
| Identity verified? (method) | |
| Action taken | |
| Response sent at | |
| Due date / deadline | |
| Outcome / notes | |

Retain the request register and correspondence for accountability and legal
defence (recommended 5 years) with access restricted to the controller. Delete
the request content itself after that period unless a legal obligation
requires longer.
