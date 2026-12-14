# LGPD compliance documents — flashnotes hosted service

Operational documents for the controller of the hosted service at
`https://flashnotes.app`. They cover only the hosted instance; self-hosted
instances operated by third parties have their own controller.

## Controller facts

| Item | Value |
| --- | --- |
| Controller | flashnotes project |
| Service | `https://flashnotes.app` (hosted service only) |
| Privacy / DPO contact | `flashnotes+devalesoficial@gmail.com` |
| Hosting jurisdiction | Brazil (application server, PostgreSQL, Redis) |
| Email provider | Gmail / Google LLC (USA) for the privacy contact mailbox |
| Legal basis for core service | Contract performance (LGPD art. 7, V) |
| Legal basis for security / anti-abuse | Legitimate interest (LGPD art. 7, IX) |
| Legal basis for rights requests | Legal obligation (LGPD art. 7, II) |
| Public notice / terms | `PRIVACY.md`, `TERMS.md`, `/privacy`, `/terms` |
| Effective date | 14 December 2026 |

## Documents

| Document | Purpose |
| --- | --- |
| [`PRIVACY.md`](../../PRIVACY.md) | Public Privacy Notice, pt-BR + English |
| [`TERMS.md`](../../TERMS.md) | Public Terms of Use, pt-BR + English |
| [`retention-policy.md`](./retention-policy.md) | Data categories, retention periods, deletion mechanisms and known gaps |
| [`incident-response.md`](./incident-response.md) | Security incident response and ANPD/data subject notification runbook |
| [`processing-record.md`](./processing-record.md) | Records of processing activities (ROPA / registro das operações) |
| [`data-subject-requests.md`](./data-subject-requests.md) | Intake, verification and handling of LGPD data subject requests |

## Implementation notes

- The public pages `/privacy` and `/terms` are static SPA routes in `web/` and
  are publicly reachable without authentication. Their source text lives in
  `web/src/legal/`.
- Sign-up displays the notice: "Ao criar uma conta, você concorda com os Termos
  de Uso e declara ter lido o Aviso de Privacidade." with links to `/terms` and
  `/privacy`.
- The app does **not** store a terms or privacy acceptance version/timestamp
  on `User`; the notice is informational and relies on contract performance as
  the legal basis. If a clickwrap record is needed later, add fields to `User`
  with a Prisma migration and API tests.
- The public notice states no fixed retention periods for infrastructure
  access logs, privacy-channel messages or backups, because none is configured
  in this repository today; it describes them as operator-configured. If a
  period is configured on the production server, tighten the notice wording
  to match (see `retention-policy.md`).
- These documents are operational templates prepared from the codebase; have
  Brazilian counsel review them before relying on them as legal advice.
