# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.1](https://github.com/alessandromalacarne/flashnotes/compare/v0.3.0...v0.3.1) (2026-12-02)


### Fixed

* **api:** update vulnerable cross-spawn resolution ([d4098f2](https://github.com/alessandromalacarne/flashnotes/commit/d4098f2d6ae46ddc1e6bbeb8610dc724e715d466))

## [0.3.0](https://github.com/alessandromalacarne/flashnotes/compare/v0.2.0...v0.3.0) (2026-11-30)


### Added

* **web:** add i18n support to the website ([dd43392](https://github.com/alessandromalacarne/flashnotes/commit/dd433921fdc86d12d3a3f9cfcfdf1ee780e0da0a))
* **web:** set up i18next with an English dictionary ([1c6bb5c](https://github.com/alessandromalacarne/flashnotes/commit/1c6bb5c01cb5a538629924b9e077a6342d08c602))
* **web:** translate UI copy through i18next ([d19ba94](https://github.com/alessandromalacarne/flashnotes/commit/d19ba94b50b13aea74df377727680a1d52bf8464))


### Fixed

* **web:** repair the merged NoteCard editor hooks ([a983a22](https://github.com/alessandromalacarne/flashnotes/commit/a983a22e4f7c1ca2fe06193a292e4b648a943ea6))

## [0.2.0](https://github.com/alessandromalacarne/flashnotes/compare/v0.1.0...v0.2.0) (2026-11-29)


### Added

* **web:** remove a group from a note via its chip ([001b9df](https://github.com/alessandromalacarne/flashnotes/commit/001b9df03b5eb2fc7be842165afbb24edd1c6eb6))
* **web:** remove a group from a note via its chip ([94d6fa0](https://github.com/alessandromalacarne/flashnotes/commit/94d6fa06cd92482c94dfb7c4f97e651156486140))


### Changed

* **web:** apply the new theme to pages ([24567fa](https://github.com/alessandromalacarne/flashnotes/commit/24567faf8b28d8cde2647f691aabb8dc6028231b))
* **web:** migrate the app to the soft precision theme ([66e4e29](https://github.com/alessandromalacarne/flashnotes/commit/66e4e2979921466dc55065ee46c4bf333a3344a0))
* **web:** remap theme tokens to the soft precision palette ([93b8bf8](https://github.com/alessandromalacarne/flashnotes/commit/93b8bf8cd63a65e752ea28e002ab5e0cac5e6c94))
* **web:** restyle shared components with the new tokens ([f9a8806](https://github.com/alessandromalacarne/flashnotes/commit/f9a880642989deb26e6db96e544778b9ece34787))
* **web:** split note mutations from the editor state ([182e05d](https://github.com/alessandromalacarne/flashnotes/commit/182e05db05e0d68c55cd2573ffd16803d65b71f6))

## [Unreleased]

## [0.1.0] - 2026-11-27

First public release. The project is in initial development (`0.y.z`), so the
public API may change between minor versions.

### Added

- **Notes and groups.** A note is valid only when it ends with at least one
  `@group` marker; markers are stripped from the stored body and linked to the
  group. Notes can be created, listed, filtered by group, edited and deleted.
- **Local-first storage.** Notes and groups live in a per-user SQLite database
  in the browser (SQLite WASM over OPFS). The app reads and writes locally and
  keeps the database across sign-out.
- **Guest workspace.** Visitors can write and browse notes in a local workspace
  without creating an account.
- **Demo account.** A shared, flagged demo identity entered from "Try demo",
  with a seeded note set and a reset control. Demo data stays local and is
  cleared when the demo is entered or left.
- **Accounts.** Sign-up, sign-in, sign-out and `GET /auth/me`, with cookie
  sessions (`HttpOnly`, `SameSite=Lax`, 3-day idle and 14-day absolute
  lifetimes).
- **Composer.** Shift+Enter sends, Enter inserts a newline; the shortcut is off
  on touch devices and clicking anywhere focuses the field.
- **Groups page.** Groups with note counts, most used first, plus a group page
  with an empty composer, inline editing and delete behind a confirm step.
- **Shared core.** `@flashnotes/core` owns the trailing-marker parser, note
  validation, error messages and limits used by both the API and the web app.
- **API.** Auth, notes and groups routes with `class-validator` DTOs and
  human-readable HTTP errors.
- **Operations.** Nginx site config, `scripts/pg.sh` for local PostgreSQL,
  `compose.yaml`, a Nix devShell, and CI that runs the mido guardrails ladder
  and `npm audit` for `api`, `core` and `web`.

### Fixed

- Editing a note keeps the groups it already belongs to; another trailing
  marker adds a group on top.
- Only a marker at the end of the note links a group: `#home`, `foo@bar.com`
  and a marker followed by punctuation stay plain text.
- The trailing-marker parser stays linear on adversarial notes.
- Emails are trimmed, NFC-normalized and lowercased before storage, preventing
  duplicate accounts from Unicode variants.

### Security

- Every notes and groups route requires a live session; `GET /auth/me` answers
  `200 { "user": null }` for anonymous callers.
- Public user reads select only `id`, `email` and `isDemo`, never the password
  hash.
- The session cookie is `Secure` and uses the `__Host-` prefix when
  `NODE_ENV=production`.
- Sign-up and sign-in are throttled per client, with a dedicated bucket for
  `POST /auth/demo` and a progressive per-account lockout after repeated
  password failures. The demo account cannot be used as a password account.

[Unreleased]: https://github.com/alessandromalacarne/flashnotes/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/alessandromalacarne/flashnotes/releases/tag/v0.1.0
