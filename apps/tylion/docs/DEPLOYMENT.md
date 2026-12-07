# Deployment runbook

Status: production 0.2.3 was verified on 2026-11-27. Both B2 buckets are now allPrivate. Version 0.2.4 is prepared to require authorized access for both collections and show an anonymous sign-in screen; run the staged server update to apply the matching API/UI. Existing server-based public assets are unchanged.

## Build and package

Run `npm run check`, then `npm run package`. A timestamped directory under `release/` contains:

- `frontend/`: static assets for cPanel; no backend or credentials.
- `backend/dist/`: compiled API.
- Root package/lock files for `npm ci --omit=dev` on the backend host.
- `.env.example` and this runbook; no populated `.env`, rclone config, media, or keys.

For same-origin routing, leave `VITE_API_BASE_URL` blank and `TYLION_BASE_PATH=/`. The Node server serves the packaged frontend automatically. A separate cPanel frontend is an alternative, not the selected initial plan. No cPanel Node support is assumed.

## Existing Windows server

1. Copy the **packaged** frontend, backend, package.json, and package-lock.json into `E:\tylion` (not source media).
2. Run `npm ci --omit=dev` from `E:\tylion` on the server.
3. Create `E:\tylion\.env` with HOST=127.0.0.1, PORT=8170, NODE_ENV=production, TYLION_ORIGIN=https://tylion.jeffersonwm.com, TYLION_STORAGE=b2, TYLION_AUTH_BASE_URL=https://auth.jeffersonwm.com, and the B2 region/endpoint. Provision both dedicated read-only keys via backend-only environment variables or a credential file outside the release directory, restricted to the server account. Do not copy this PC's rclone config to the server.
4. Deploy the prepared Tylion app-registry entries in Auth/Multimillion. Verify Auth has SESSION_COOKIE_DOMAIN=.jeffersonwm.com. Private scans default to owner-only; leave TYLION_SCANS_USER_IDS blank unless deliberately granting access. Validate a real owner session on the production hostname before relying on private browsing.
5. Verify `http://127.0.0.1:8170/api/health` locally before routing traffic.
6. Configure a tunnel to that HTTP origin and verify public HTTPS routing.
7. Verify both `/` and `/api/health` through `tylion.jeffersonwm.com`, then public browsing and the owner/private-access flow. cPanel is only needed for a separate marketing page.

The shared launcher has an opt-in Tylion entry. It starts the API only after compiled backend and .env exist at E:\tylion. The tunnel entry starts only when its external token file exists. No server process or tunnel is started by repository setup.

After staging the release, production `.env`, and protected external credentials, run `powershell -NoProfile -ExecutionPolicy Bypass -File E:\tylion\Setup-Tylion.ps1` on JEFFERSHIZZLE-D. It installs runtime dependencies, prompts for a missing tunnel token using hidden input, and starts only Tylion and its connector. It refuses an occupied port 8170 and never replaces the Cloudflared Windows service. The script expects `node.exe`, `npm.cmd`, and `cloudflared.exe` on PATH. These launches are for initial verification; the shared launcher remains the existing restart mechanism.

## Go-live checks

- Public assets open anonymously as intended.
- Anonymous private listing and download requests are denied, including alternate API paths.
- Production cookies, sign-in expiry, CSRF, exact-origin CORS, and authorization are tested before enabling private browsing.
- Signed URLs never appear in analytics, referrers, shared caches, or logs.
- Backend credentials and private configuration are absent from frontend assets.
- Set usage notifications in B2. Retained object versions count toward storage.
- Restore a file and the metadata catalog from an independent backup.

## Rollback

For a staged update, copy the complete release to `E:\tylion-staging\tylion-VERSION`, then run its `Update-Tylion.ps1` on the server. It verifies the current port 8170 listener is Tylion, saves the previous application files under `E:\tylion-backups`, stops only that Node process, installs the staged files, and runs setup. The external `.env`, credentials, and tunnel process are preserved. Version 0.2.4 is prepared for this update; production owner/session verification is still required after restart.

Keep the preceding release package. Restore its frontend and backend, keep the external .env, and restart only Tylion. Do not change bucket visibility or delete data to roll back code. Future database migrations must define backward compatibility before release.
