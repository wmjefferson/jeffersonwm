# Existing tooling integration

## Local Dotcoms checkout

Canonical source: `C:\Users\wmjef\Desktop\Precious Box\Dotcoms\jeffersonwm\apps\tylion`.

The enclosing JeffersonWM repository now recognizes `tylion` in:

- `scripts/versions.mjs`: current-version summary.
- `scripts/version-and-log.mjs`: semantic version bumps and logged builds.
- `scripts/logged-build.mjs`: build log and local versions manifest.
- `scripts/version-log.mjs`: Tylion log filtering.
- Root npm commands: `install:tylion`, `dev:tylion`, `build:tylion`, `check:tylion`, `package:tylion`, `buildlog:tylion`, `jeffvers:tylion`, and `version:patch:tylion` / `minor` / `major`.
- Aggregate `install:all` and `build:all` include Tylion.

Tylion's own buildlog/version adapters pass `--local-only`. This flag was added to the shared logger and forwarded through the bump command. It updates the local versions manifest and existing network build log without triggering the logger's automatic FTP upload. Existing apps retain their previous behavior unless they explicitly pass the new flag.

Do not copy these shared tools into Tylion. A normal app build and CI remain independent of them; version-log integration locates the enclosing repository or `JEFFWM_ROOT` on another machine.

## Server scripts

`\\JEFFERSHIZZLE-D\Dotcoms E\scripts\service-launcher.ps1` includes conditional Tylion server and tunnel specs and matching stop targets. The server spec requires `E:\tylion\backend\dist\server.js` plus `E:\tylion\.env`. The tunnel spec requires the server user's `.cloudflared/tokens/api-tylion.token`.

The shared `dotcoms-code-workspace.code-workspace` also has explicit `tylion server` and `tylion tunnel` tasks. They are not added to unconditional task dependency groups before production setup. Global PowerShell start/restart wrappers use the conditional specs automatically.

No existing service was restarted. No server runtime, production .env, token, DNS route, or cPanel deployment was created.

## Initial verification

- Type checks, access-policy tests, and frontend/backend production builds passed.
- Read-only live B2 smoke check returned folders 01–06 and a paginated 100-file page.
- Private file listing returned 401 before any storage lookup.
- Browser testing verified folder navigation, an actual image preview, and the private-collection gate.
- The release package excludes populated environment files, credentials, local media, and rclone configuration.
- Runtime package lock validated with an npm production-install dry run.

The initial read-only smoke test reused the existing protected local transfer-key configuration. Replace it with bucket-restricted **read-only** application keys before ongoing use or deployment.

## Read-only access update — 2026-11-22

Tylion v0.2.0 uses newly validated bucket-restricted read-only keys from an external protected credential file on this PC. The production package serves frontend and API together. Auth/Multimillion v0.5.4 includes the Tylion membership registry entry; its deployment and actual hostname sign-in verification are still pending. Personal scans default to owner-only access even for other Tylion members/admins. See AUTH.md for verified behavior and remaining deployment checks.
