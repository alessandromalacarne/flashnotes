# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.10.1](https://github.com/alessandromalacarne/flashnotes/compare/v0.10.0...v0.10.1) (2027-01-01)


### Changed

* **web:** let sync own the sync session token ([6310d97](https://github.com/alessandromalacarne/flashnotes/commit/6310d97c84a0c0ed09f95c8b2e83808b2fc636b7))
* **web:** let sync own the sync session token ([2dea36c](https://github.com/alessandromalacarne/flashnotes/commit/2dea36ca05d074c301efa9d8b93a08c8e0d9c586))

## [0.10.0](https://github.com/alessandromalacarne/flashnotes/compare/v0.9.2...v0.10.0) (2027-01-01)


### Added

* **api:** drop legacy notes API and demo account ([5c1c2bf](https://github.com/alessandromalacarne/flashnotes/commit/5c1c2bf3e07b5e81b2f509dbc2767438f1d9321f))
* **web:** cancel sync startup when the session ends ([6b33584](https://github.com/alessandromalacarne/flashnotes/commit/6b33584e1e5fc3f18ffee3188f502b8ef9d72be6))
* **web:** drop demo account and simplify auth flow ([2e1419f](https://github.com/alessandromalacarne/flashnotes/commit/2e1419f4d5ccaad447fe6496b8164adda1cebfaa))
* **web:** make notes local-first with optional sync ([9dc1b15](https://github.com/alessandromalacarne/flashnotes/commit/9dc1b154bc1cbac2fd20a6066e571f7a4be80115))
* **web:** report failed legacy migration instead of swallowing it ([b9aed9f](https://github.com/alessandromalacarne/flashnotes/commit/b9aed9f6ab59d5f6156c4a631a8add7b0725e88d))
* **web:** unify local store on one database ([5fa6c63](https://github.com/alessandromalacarne/flashnotes/commit/5fa6c63df86181a5d8ccc7108c9899977fd49c20))


### Fixed

* **api:** trust loopback proxy when resolving client IP ([b336716](https://github.com/alessandromalacarne/flashnotes/commit/b3367166c0cf2f597506e347bead2372084e0f0e))
* **load:** address PR [#147](https://github.com/alessandromalacarne/flashnotes/issues/147) review findings ([61af52b](https://github.com/alessandromalacarne/flashnotes/commit/61af52bef59348f5adb89d9bb3f8fa3ab3ce093f))
* **load:** honour THINK_MAX_S in auth scenario ([edd72b1](https://github.com/alessandromalacarne/flashnotes/commit/edd72b13d409bccb92715f41404fa86451564928))
* **load:** pick session cookie by known name ([cd91124](https://github.com/alessandromalacarne/flashnotes/commit/cd91124d2d80fc5067cb8c0323f4152416c6c3fe))
* **web:** format LandingPage after rebase resolution ([a2ec1a7](https://github.com/alessandromalacarne/flashnotes/commit/a2ec1a70e772e98a6b767828b92d69e045512123))

## [0.9.2](https://github.com/alessandromalacarne/flashnotes/compare/v0.9.1...v0.9.2) (2026-12-29)


### Fixed

* **api:** override mysql2 with patched release ([4fda02d](https://github.com/alessandromalacarne/flashnotes/commit/4fda02d9c262fee49f46efa8ee275cc22c464262))

## [0.9.1](https://github.com/alessandromalacarne/flashnotes/compare/v0.9.0...v0.9.1) (2026-12-20)


### Fixed

* **web:** fail loudly when a legacy leader cannot wipe ([0779f80](https://github.com/alessandromalacarne/flashnotes/commit/0779f802f076a4680de9bca3f50cbbfa928bef2c))
* **web:** serialize same-user ops around the local wipe ([0fa8760](https://github.com/alessandromalacarne/flashnotes/commit/0fa87605ca79621d1016fa134e94fea5f445d062))
* **web:** wipe local database before account deletion ([20fc63d](https://github.com/alessandromalacarne/flashnotes/commit/20fc63d53a4ad41050e3ea580c1e852f8fd3592b))
* **web:** wipe local database when an account is deleted ([c864ab8](https://github.com/alessandromalacarne/flashnotes/commit/c864ab830cdd5cf1bdc048d6de97cfdb7c5dad4d))

## [0.9.0](https://github.com/alessandromalacarne/flashnotes/compare/v0.8.0...v0.9.0) (2026-12-14)


### Added

* **web:** add legal pages and notice links ([819bde9](https://github.com/alessandromalacarne/flashnotes/commit/819bde9d651689b938d329e2d07090baa622c0d3))
* **web:** add LGPD legal pages and hosting documents ([af73c96](https://github.com/alessandromalacarne/flashnotes/commit/af73c96060efd06a18e6252d92b24b03fd952ed4))


### Changed

* **web:** generate root legal markdown from web source ([3207789](https://github.com/alessandromalacarne/flashnotes/commit/3207789b2b52fcd1ad84d0f444ca799bcc0aa8ce))

## [0.8.0](https://github.com/alessandromalacarne/flashnotes/compare/v0.7.0...v0.8.0) (2026-12-14)


### Added

* **api:** remove the demo sign-in endpoint ([fcd6794](https://github.com/alessandromalacarne/flashnotes/commit/fcd6794e8cce83f06dc0f4fbbfaeb1c03ff3cff3))
* remove the demo account, keep the anonymous workspace ([0f330b9](https://github.com/alessandromalacarne/flashnotes/commit/0f330b9d5dcf98cb59592dbd9e662d627405be6d))
* **web:** replace Try demo with an app link ([fb78708](https://github.com/alessandromalacarne/flashnotes/commit/fb7870871bc90ea37142b9195f4e2c4a4d3c8bb0))


### Fixed

* **web:** match language switcher to nav buttons ([9dd44a4](https://github.com/alessandromalacarne/flashnotes/commit/9dd44a4f25b39dbb52faa24bdb15abbcf310770b))
* **web:** match language switcher to nav text buttons ([b96c681](https://github.com/alessandromalacarne/flashnotes/commit/b96c681974a70571b5763dda4c4e0095e06dd545))


### Changed

* **api:** remove legacy notes and groups routes and tables ([4ba997b](https://github.com/alessandromalacarne/flashnotes/commit/4ba997b6f644744ebb6ca30ff55ab48f56c6a231))
* **core:** remove isDemo from the User type ([c4bf36b](https://github.com/alessandromalacarne/flashnotes/commit/c4bf36ba64ce8bc714eb60c5136ddba4371455ff))
* remove contracts directory ([5f80a16](https://github.com/alessandromalacarne/flashnotes/commit/5f80a165ab1a79effd7abfe7ec4cb968751c93fc))

## [0.7.0](https://github.com/alessandromalacarne/flashnotes/compare/v0.6.0...v0.7.0) (2026-12-13)


### Added

* **web:** add a notes-changed channel for tabs ([a65a40d](https://github.com/alessandromalacarne/flashnotes/commit/a65a40d9d9c77f6bfaa89903a8c6e97f98845e19))
* **web:** inform open pages when notes change ([85c002a](https://github.com/alessandromalacarne/flashnotes/commit/85c002acda2cefb714a1337091149d7e70fa3a33))
* **web:** use feather image as app logo ([1bae8ac](https://github.com/alessandromalacarne/flashnotes/commit/1bae8ac379167d658a7f43a6250ced2762997f93))
* **web:** use feather image as app logo ([adbfc09](https://github.com/alessandromalacarne/flashnotes/commit/adbfc09857ce120dd6761662643ec4057f19edea))


### Fixed

* normalize group lookups; rename request ids; correct routing docs ([1b332af](https://github.com/alessandromalacarne/flashnotes/commit/1b332afd44e7c5da6b6e659a790d7e4bfb20d8b6))
* **web:** drop the stale sync-unavailable copy ([863d1ba](https://github.com/alessandromalacarne/flashnotes/commit/863d1bad5547afba47aa9aafdb9ee3a79fe2eaf0))
* **web:** drop the stale sync-unavailable copy ([0f09498](https://github.com/alessandromalacarne/flashnotes/commit/0f09498e822b8c954a24568990657b5b6fc0579d))
* **web:** inform open pages when notes change ([aff45fa](https://github.com/alessandromalacarne/flashnotes/commit/aff45fadec1f3fc01fc473d9e016154e416310bc))

## [0.6.0](https://github.com/alessandromalacarne/flashnotes/compare/v0.5.1...v0.6.0) (2026-12-13)


### Added

* **api:** ship prisma as a production dependency ([ab34cef](https://github.com/alessandromalacarne/flashnotes/commit/ab34cef8541b687bf2f8dc631c68046e340a697d))
* **deploy:** add server deploy script and units ([ed47fe9](https://github.com/alessandromalacarne/flashnotes/commit/ed47fe95cffcb799a8523c695e04fb6a214e6595))
* **deploy:** latch checksum mismatch after 3 tries ([25f2abb](https://github.com/alessandromalacarne/flashnotes/commit/25f2abb1f01c83f11755cc6f4767127fa060a5fc))
* **deploy:** pull release assets instead of SSH push ([5f0c153](https://github.com/alessandromalacarne/flashnotes/commit/5f0c1535e1ea1b85ca7e5345311df6bc76bc1d49))
* **deploy:** start the production stack at boot ([7b61806](https://github.com/alessandromalacarne/flashnotes/commit/7b61806956ee9812e38c3cfbd0cdbf57eec4e6e8))
* **web:** delete account from the account menu ([cbaf998](https://github.com/alessandromalacarne/flashnotes/commit/cbaf99838c23673b97c662f0bc6e257ba6a0d344))


### Fixed

* **deploy:** align install steps and pull unit with timer ([b46df80](https://github.com/alessandromalacarne/flashnotes/commit/b46df801d73f44f164c5fa6b41738223a7f840c7))
* **deploy:** append system PATH instead of prepending in deploy.sh ([bff917f](https://github.com/alessandromalacarne/flashnotes/commit/bff917f6b77f875cf643957c04d1dfcbdad125c7))
* **deploy:** enumerate PostgreSQL versions in sudoers for sudo-rs ([0ccfa91](https://github.com/alessandromalacarne/flashnotes/commit/0ccfa913cd6ae376e7db598d6eaca3759bbffcbb))
* **deploy:** enumerate PostgreSQL versions in sudoers for sudo-rs ([f214e57](https://github.com/alessandromalacarne/flashnotes/commit/f214e575551b986200080650cdcff4c3c6e5a4e9))
* **deploy:** keep previous release outside prune budget ([30f98af](https://github.com/alessandromalacarne/flashnotes/commit/30f98afcc443769c5f9a527ac2d993bdd865d8aa))
* **deploy:** scope sudoers to exact pg.sh invocations ([1c2bf87](https://github.com/alessandromalacarne/flashnotes/commit/1c2bf87319d0438fe2a9e1838be9e2fe20377701))
* **web:** surface account deletion failures in the menu ([a84cc17](https://github.com/alessandromalacarne/flashnotes/commit/a84cc17dc8e97f8bb9d6eae63f513741af398e29))


### Changed

* **web:** extract session actions from AuthProvider ([fabdf1b](https://github.com/alessandromalacarne/flashnotes/commit/fabdf1beabedc60c03d445a1c223646d70539c86))
* **web:** extract session actions from AuthProvider ([0f7dfc6](https://github.com/alessandromalacarne/flashnotes/commit/0f7dfc6129d0eea38169c97661b757c1a90ab538))

## [0.5.1](https://github.com/alessandromalacarne/flashnotes/compare/v0.5.0...v0.5.1) (2026-12-13)


### Fixed

* **web:** elect a leader tab to own the local database ([ac929e4](https://github.com/alessandromalacarne/flashnotes/commit/ac929e45420a17fc29d71228ce9d30b95e98d87b))

## [0.5.0](https://github.com/alessandromalacarne/flashnotes/compare/v0.4.0...v0.5.0) (2026-12-04)


### Added

* **core:** share the sync push limit ([bdc9896](https://github.com/alessandromalacarne/flashnotes/commit/bdc98961ac28524f50ca21315e5b1b6dbceebaaa))
* **web:** call the sync endpoints ([90e7ebc](https://github.com/alessandromalacarne/flashnotes/commit/90e7ebc3fe0bea0d29b9e6f008cd2f759d489c8e))
* **web:** make the local notes database sync-ready ([863b791](https://github.com/alessandromalacarne/flashnotes/commit/863b791ca1cf2f28607e364a55834525d8146d67))
* **web:** read and apply the server's merged sync state locally ([96c5617](https://github.com/alessandromalacarne/flashnotes/commit/96c5617789db75abdffc32b27d39128f2da82baf))
* **web:** sync local notes on load and after every mutation ([6801e5e](https://github.com/alessandromalacarne/flashnotes/commit/6801e5e1f4d1dd0e5b5f1a7ddee85829ad3bba81))
* **web:** sync local notes with the server through /sync ([d613030](https://github.com/alessandromalacarne/flashnotes/commit/d613030f2bb5e9f7452c14760f0fe984e35fdc9a))


### Fixed

* **web:** sync group deletions to the server ([9b5b78a](https://github.com/alessandromalacarne/flashnotes/commit/9b5b78a836b7b3b9cc3bf0b78df1a2792881d56f))

## [0.4.0](https://github.com/alessandromalacarne/flashnotes/compare/v0.3.1...v0.4.0) (2026-12-03)


### Added

* **api:** store normalized content for grouped sync notes ([3283b57](https://github.com/alessandromalacarne/flashnotes/commit/3283b57d00c59ef16a7bfffd3e505cd69d2ddc90))
* **api:** sync notes between devices ([58773ad](https://github.com/alessandromalacarne/flashnotes/commit/58773ad9271b9d53dcef71db02e5d758bb700bfc))
* **web:** show the app version in the app footer ([20e5cb8](https://github.com/alessandromalacarne/flashnotes/commit/20e5cb8dfe79bec2ded498d1bbad1128ac7f511d))


### Fixed

* **api:** normalize sync group names to NFC ([4b2cfaf](https://github.com/alessandromalacarne/flashnotes/commit/4b2cfaf8949d7cfa7f19af1403eb3a632d6b97c2))
* **core:** accept combining marks in group names ([c1e55d6](https://github.com/alessandromalacarne/flashnotes/commit/c1e55d6ea213a3535242df9e56c97bec576786f0))


### Changed

* **api:** give the sync state its own types module ([e354eb3](https://github.com/alessandromalacarne/flashnotes/commit/e354eb3dba02d9bb2218201cb1620f2727016e0c))
* **api:** select the sync note fields instead of mapping rows ([bcd3b54](https://github.com/alessandromalacarne/flashnotes/commit/bcd3b54484d6052f69796ef26509ea314cde10aa))
* **api:** sort sync notes in one place ([b5801d0](https://github.com/alessandromalacarne/flashnotes/commit/b5801d09aacb05dd6d6ca7679c7f50413c510f88))
* **api:** split the sync content checks by case ([67123eb](https://github.com/alessandromalacarne/flashnotes/commit/67123eb327fee0749e6d9d69859d0d6279f547da))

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
