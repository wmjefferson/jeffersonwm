# Tylion — paused / resume here

Paused at the user's request on 2026-11-27. The user will use Google Drive in the browser and sort their files before deciding whether to resume this app. No further feature work, migration, Google connection, uploads, or purchases are planned while paused.

## Verified state at pause

- Local source/package version: 0.2.4. Public health endpoint also reported Tylion 0.2.4, status ok, when this note was saved.
- Source: JeffersonWM apps/tylion. React frontend, Node/Express backend, existing JeffersonWM Auth.
- Production runtime: E:\tylion on JEFFERSHIZZLE-D; tunnel tylion; https://tylion.jeffersonwm.com; origin http://127.0.0.1:8170.
- Local development: frontend 5180, API 8170. Other apps retain 8140 (Billionaire), 8150 (Stallioneer), and 8160 (Scallions).
- B2 buckets dooky-detective and scans-art were both verified allPrivate on 2026-11-27.
- Both Tylion collections now require authorized access. Owner access is supported; anonymous collection discovery reveals no collection names. File links expire after two minutes.
- Sign out revokes the shared JeffersonWM Auth session. Access is checked automatically on load and tab return, and periodically while visible.
- Read-only file browsing, image previews, and downloads are implemented. Last required checks: 15 tests, type checks, and production build passed.
- Public assets remain on the existing server APIs/tunnels; no source media was moved or deleted.
- Google AI Pro storage can potentially be used through Drive API/rclone, but no Google connection or migration has been configured.
- Pausing did not stop or disable the running server/tunnel, remove credentials, change buckets, or alter billing.

## Resume

1. Read this note, docs/DECISIONS.md, and ROADMAP.md. Earlier public-B2 plans in those documents are historical.
2. Ask what the user wants after sorting their files: Drive-only browsing, encrypted backup commands, or renewed Tylion development. Do not assume a paid B2 expansion is still desired.
3. Recheck repository changes and the live version before editing or deploying. Respect unrelated JeffersonWM changes; do not commit the entire dirty workspace.
4. Start local development from the JeffersonWM repository with npm run dev:tylion. Alternatively run npm run dev from apps/tylion. Open http://127.0.0.1:5180.
5. Use the deployed hostname for real shared-cookie Auth tests. The localhost address cannot receive production domain cookies.
6. Any Google provider work should be a small, separately authorized test. Keep JeffersonWM login independent of backend Google authorization; preserve private defaults.

## Deployment / recovery references

- Latest prepared package is under release/tylion-0.2.4-*.
- Staged server update: E:\tylion-staging\tylion-0.2.4\Update-Tylion.ps1. Health already reports this version; do not rerun it merely to resume.
- Server update creates application backups under E:\tylion-backups. External .env and protected credentials remain outside release packages.
- B2 runtime credentials are external and restricted; no secrets belong in this note, Git, browser code, or chat.
- See docs/DEPLOYMENT.md for setup, update, and rollback details. Never restart unrelated apps or replace the existing Cloudflared Windows service.

This is a local handoff record, not a Git commit or GitHub push.