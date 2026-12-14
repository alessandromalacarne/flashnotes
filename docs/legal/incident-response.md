# Security incident response runbook — flashnotes hosted service

Effective: 14 December 2026. Controller: flashnotes. Privacy / DPO contact:
`flashnotes+devalesoficial@gmail.com`.

This runbook covers personal data security incidents under LGPD arts. 46–48
and ANPD regulations. Confirm the current ANPD notification deadline and form
before relying on it.

## Roles

- **Incident lead / controller**: `flashnotes` (privacy contact mailbox).
  Decides on containment, notifications and external communication.
- **Technical responder**: the operator with access to the production server,
  systemd units, PostgreSQL, Redis and nginx. Preserves evidence, applies fixes
  and verifies recovery.
- **Legal support** (when engaged): advises on notification content and
  regulator interaction.

## What counts as an incident

Any confirmed or suspected unauthorised access, loss, alteration, disclosure,
destruction or unavailability of personal data (for example leaked session
data, database access, exposed credentials, accidental deletion, misconfigured
backups or nginx logs). Near misses are recorded too.

## Severity and risk assessment

Assess whether the incident may cause **relevant risk or damage** to data
subjects: data categories (notes may contain sensitive personal data), number
of affected users, possibility of identification, minors, financial or
discriminatory harm, and whether credentials or sessions were exposed. When in
doubt, treat as notifiable and document the reasoning.

## Response steps

1. **Detect and record**: timestamp in UTC (and local time), reporter, affected
   system, initial symptoms. Preserve logs and evidence before cleanup or
   redeploy.
2. **Triage**: confirm whether personal data is involved, estimate scope
   (users, tables, log files, time window) and severity.
3. **Contain**: rotate exposed secrets (`DATABASE_URL`, `REDIS_URL`, SMTP or
   GitHub tokens if any), revoke sessions (`deleteUserSessions` or Redis key
   deletion), block abusive traffic at nginx, disable compromised access, stop
   a vulnerable release (roll back with `deploy.sh` or the poller rollback
   procedure in `DEPLOY.md`). Keep evidence copies.
4. **Eradicate and recover**: patch the root cause, redeploy through the
   release process, verify health, restore from backups only after confirming
   backup integrity/cleanliness, and confirm normal service.
5. **Notify**:
   - **ANPD**: notify security incidents that may cause relevant risk or damage
     within the deadline set by ANPD regulation (currently up to **3 business
     days** from becoming aware — verify the current rule before relying on
     it), using the ANPD incident communication channel/form. If not notifying,
     record the justified decision.
   - **Data subjects**: communicate affected users when the incident may pose
     relevant risk or damage to them, in clear language, with the measures
     taken and what they can do (for example change password, check devices).
   - **Content of the notification**: description of the incident and affected
     data, number and categories of data subjects, measures taken and planned,
     risks involved, reasons for any delay, and a contact channel.
6. **Post-incident**: within 5 business days conduct a blameless review;
   update security controls, this runbook, the processing record and, if data
   categories or practices changed, `PRIVACY.md`. Retain the incident record
   for 5 years.

## Incident register template

| Field | Content |
| --- | --- |
| Incident ID | |
| Detected at (UTC) | |
| Detected by / source | |
| Systems and data categories | |
| Estimated affected subjects | |
| Relevant risk? (Y/N + reasoning) | |
| Containment actions and time | |
| ANPD notified at | |
| Data subjects notified at | |
| Fix / follow-ups | |
| Review date | |

## Security controls currently in place

Scrypt password hashing (`PasswordHasher`); session cookie `HttpOnly`,
`SameSite=Lax`, `Secure` and `__Host-` in production; Redis session TTL
(3 days idle / 14 days absolute); CSRF protection; security headers via
`app.useSecurityHeaders()`; rate limiting and progressive login lockout;
per-user query scoping; `select: { id, email }` on public user reads; DELETE
account revokes sessions and cascades sync data; production deploy verifies
release SHA-256 and health-checks with rollback; server has no inbound SSH
port (pull deployment).
