# Tylion — archived

Archived at the user's explicit request on 2026-11-27. This supersedes the earlier pause notice. Keep the project recoverable for a future date; no further development, Google integration, file migration, or storage expansion is planned.

## Preserved

- Source remains in JeffersonWM apps/tylion; application version 0.2.4.
- Deployed files remain at E:\tylion on JEFFERSHIZZLE-D.
- B2 buckets dooky-detective and scans-art remain private, with their data retained. No objects were deleted or moved.
- External credentials, runtime .env, release packages, staged updates, backups, tunnel token, hostname, and route remain for recovery.
- No Git commit/push or repository-wide GitHub archival was performed; this app shares its repository with active products.

## Disabled

- ARCHIVED markers exist in local source and E:\tylion.
- Local npm run dev is blocked by the marker.
- The shared server launcher omits Tylion's server and tunnel while the server marker exists.
- Explicit VS Code server/tunnel tasks and server setup/update scripts refuse to start an archived app.
- Tylion is excluded from the monorepo aggregate installation command.
- Its dedicated GitHub workflow is retained as .github/workflows/tylion.yml.disabled.
- Existing processes still require the server archive command below. File edits through the share do not stop a running process.

## Finish stopping on the server

Run on JEFFERSHIZZLE-D:

powershell -NoProfile -ExecutionPolicy Bypass -File E:\tylion\Archive-Tylion.ps1

The script verifies the port 8170 process is Tylion, stops only it and Cloudflared processes using api-tylion.token, then records E:\tylion\archive-complete.txt. It does not stop other applications, install/uninstall Windows services, remove Cloudflare routes, or change cloud data. Before that receipt exists, do not claim the running server/tunnel has been stopped.

## Restore at a future date

1. Read this file, docs/PAUSED.md (historical deployment details), docs/DECISIONS.md, and ROADMAP.md.
2. Confirm the user's current goals and storage provider; Google Drive has not been integrated.
3. Inspect source changes, runtime health, credentials, and occupied ports. Tylion uses API 8170 and dev frontend 5180. Other products own 8140, 8150, and 8160.
4. Deliberately remove only the local and server ARCHIVED marker files after restoration is authorized. Do not delete source, media, credentials, buckets, or backup directories.
5. Re-enable the dedicated workflow and aggregate installation only if desired. Launcher and workspace guards automatically permit Tylion after the server marker is removed.
6. Run required checks and start local development with npm run dev:tylion from JeffersonWM. Use the production domain for real shared-session authentication tests.
7. On the server, start Tylion and its dedicated tunnel using the existing shared launcher or setup runbook. Do not replace the existing Cloudflared Windows service.
8. Verify the hostname, anonymous denial of both collections, owner access, and sign-out before considering the archive lifted.

Archive status does not cancel paid storage or subscriptions. Kept B2 objects remain stored.
## Shutdown confirmation

Verified the server receipt on 2026-11-27: archive-complete.txt reports archived and stopped at 18:14:02 Pacific time. No need to rerun the archive script merely to confirm the archive.

Shared records: other/actions/2026-11-27-tylion-storage-trajectory-and-archive.md and other/actions/conversations/tylion-conversation.md.
Published note: https://jeffersonwm.com/feed/#entry-679965.
GitHub status draft: docs/GITHUB-STATUS.md.