# Decisions — 2026-11-21

- Tylion is a standalone product for whole files, not an image-only feature in another app.
- Backblaze B2 is the initial provider; existing OneDrive remains separate. No paid Amazon services.
- Use B2's S3-compatible API through the AWS SDK; compatibility does not require Amazon storage.
- Use mostly private collections; dooky-detective is explicitly public.
- Public test collection: photos/01–06. Private test collection: existing scans-art objects.
- Start read-only, test small, then deploy. Uploads, moves, and deletion are later work.
- React/TypeScript frontend and Node/Express backend match current tooling. Production uses the Stallioneer-style single-host application route selected below; cPanel remains optional for a marketing page.
- Start with direct storage listing. Introduce a catalog database when tags, global search, or audit history require it; select the engine then.
- The scaffold denies private access until real identity and per-object authorization exist.
- Use the established JeffersonWM version tools, with local-only build logging to avoid incidental FTP publishing.
- Keep source in JeffersonWM `apps/tylion`, production runtime on E:\tylion, and secrets out of the repository. Tylion is a standalone product within the shared apps repository.
- No GitHub push, production tunnel, cPanel upload, or paid service is created in this setup pass.

## Confirmed direction — 2026-11-22

- Tylion uses port 8170. Ports 8140, 8150, and 8160 are reserved for Billionaire, Stallioneer, and Scallions respectively. The browser development port remains 5180.

- Product and application slug: Tylion / `tylion`, within JeffersonWM `apps/tylion`.
- Follow Stallioneer's single-host application scheme: `tylion.jeffersonwm.com`, tunnel named `tylion`, origin `http://127.0.0.1:8170` on the server. The API lives at `/api/*` under that same hostname. A separate `api-tylion` hostname is optional and not required initially.
- Production backend serves the built frontend as well as its API; local tests of the packaged single-host app passed. Development still uses frontend 5180 and API 8170.
- Use existing Auth/Multimillion for identity, with Tylion app membership and collection/object authorization to be implemented.
- Dedicated read-only B2 keys for public Dooky and private scans were entered through PowerShell, capability/scope checked, and tested against both collections on 2026-11-22. Existing read/write transfer keys remain separate.
- Do not publish routes, grant access, or change bucket visibility merely to adopt this naming scheme.
- Central Auth verification uses only the shared session cookie, never a browser-posted user object. An Auth outage, revoked session, or blocked account denies private access. Tylion membership does not automatically grant the owner's private scans; only owner status or explicit user-ID grants do.

## 2026-11-26 — session visibility and sign out

- Collection discovery returns identity and permitted collections from one session check. Private names and descriptions are omitted for anonymous, unauthorized, or unavailable sessions.
- Sign out revokes the shared JeffersonWM Auth session and forwards its expiry cookie. This signs the user out of the other apps sharing that session too.
- Check access on initial load, tab focus/visibility return, page restoration, and every minute while visible. Access changes clear stale file lists/previews and return to public Dooky if the active collection is no longer permitted.
## 2026-11-27 — private storage and provider direction

- Both B2 buckets are verified allPrivate: dooky-detective and scans-art. Dooky now uses owner authorization and short-lived file links, matching scans; anonymous collection discovery returns no names.
- Existing public assets remain on JEFFERSHIZZLE-D behind their existing APIs/tunnels. This change does not move, delete, encrypt, or republish source files, or alter those services.
- Google AI Pro storage is Google Drive/Google One capacity, shared with Gmail and Photos. Tylion can add a Drive API provider through account OAuth; it is not Google Cloud Storage or an S3 endpoint.
- Google Drive integration is a proposed next step, not yet configured. Existing JeffersonWM Auth remains the app login. A backend-held Google authorization would connect the owner's selected Drive files independently.