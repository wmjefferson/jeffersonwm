# Tylion — standalone file library roadmap

> **ARCHIVED — 2026-11-27.** Development and normal startup are disabled. Read [archive and restore instructions](docs/ARCHIVED.md) before resuming.


> Current direction (2026-11-27): all B2 collections are private. Dooky and scans require owner access; anonymous users see no collections. Public assets stay on the existing server APIs/tunnels. Earlier public-B2 milestones below are historical. Google Drive support is under consideration.

## Goal

Build a standalone web/Windows-friendly home for whole files stored in Backblaze B2. Browse and retrieve private personal files after sign-in, publish explicitly public assets for Dooky/Peri/Aph, and add organization and recovery without tying the product to another app.

## Initial scope and constraints

- Existing OneDrive remains separate; B2 grows toward approximately 2 TB on monthly pay-as-you-go billing.
- Most collections are private. `dooky-detective/photos/01`–`06` is the initial public collection; `scans-art` is private.
- No paid Amazon services. S3-compatible libraries talk directly to B2.
- Keep local originals and recoverable backups. Cloud capacity alone is not a backup policy.
- Build/test locally before deployment. Follow Stallioneer's single-host scheme: `tylion.jeffersonwm.com` serves the built frontend and `/api/*` through a dedicated tunnel to the Node runtime. cPanel is optional for a marketing page.
- Read-only first. No destructive file-management operations in the first release.

## Milestone 0 — foundation (0.1.x)

- [x] Create standalone frontend/backend/scripts/docs structure.
- [x] Add semantic versioning and JeffersonWM build/version log integration.
- [x] Add access-policy tests, type checks, build, package command, GitHub CI/templates.
- [x] Define explicit B2 collections and deny private-file endpoints by default.
- [x] Implement opt-in read-only public folder listing, pagination, basic image preview, and original-file links.
- [x] Create visual product map and setup/deployment runbooks.
- [ ] Open this roadmap as a tracking issue in the existing JeffersonWM GitHub repository and commit/push the reviewed `apps/tylion` foundation with its shared-tool integration.

Exit: clean checkout builds without credentials; no secrets or local media are tracked; public browsing works with a restricted key; private objects stay inaccessible.

## Milestone 1 — useful read-only library (0.2.x)

- [ ] Refine general-file navigation, breadcrumbs, grid/list views, sorting, and responsive layout.
- [ ] Add image thumbnails without fetching full originals for every grid cell.
- [ ] Add file details: filename, type, size, modified date, collection, visibility.
- [ ] Add safe PDF/text previews; supported audio/video playback with download fallback.
- [ ] Design global search/catalog import; clearly distinguish current-page filtering from full-library search.
- [ ] Handle unsupported formats, slow requests, expiry, pagination, and storage outages.
- [ ] Complete keyboard navigation and modal focus management.

Exit: browse Dooky 01–06 comfortably on Windows and phone; unsupported files still download; no hidden file mutations.

## Milestone 2 — private access (0.3.x)

- [x] Select existing Auth/Multimillion integration (approved 2026-11-22).
- [x] Implement server-validated sessions and per-collection/per-object authorization; private scans default to owner-only.
- [x] Add two-minute signed download/preview URLs, generated only after access checks.
- [ ] Test logout/expiry, forwarded links, cross-origin cookies, CSRF, enumeration, and denied requests.
- [x] Keep private API responses, filenames, and signed links out of public caches/logs.
- [ ] Connect private scans only after those tests pass.

Exit: anonymous requests cannot list or retrieve private objects; a signed link works only for the configured object and expires; an app UI cannot override B2 public visibility.

## Milestone 3 — deployment and recovery (0.4.x)

- [x] Select `tylion.jeffersonwm.com` with a Stallioneer-style single-host application route (approved 2026-11-22).
- [ ] Configure DNS/TLS and tunnel `tylion` to server port 8170.
- [x] Add production static-file serving and verify the packaged frontend/API on one local origin.
- [ ] Deploy the frontend/API together to the selected runtime.
- [ ] Configure dedicated tunnel/service entries and production read-only B2 keys.
- [ ] Verify production access controls, origins, sessions, and health checks.
- [ ] Configure storage/usage notifications, metadata backups, and rollback package retention.
- [ ] Test recovery with the home server unavailable; decide remote API hosting for outage independence.

Exit: production smoke test and independent restore succeed; owner understands the remaining home-server dependency.

## Milestone 4 — file management (0.5.x–0.6.x)

- [ ] Add direct-to-B2 uploads, multipart/resume, progress, cancellation, and retries.
- [ ] Enforce size/type/collection permissions and verify uploaded objects before cataloging.
- [ ] Add folders/collections, tags, favorites, bulk selection, and catalog-backed search.
- [ ] Design rename/move as verified copy plus deferred delete with collision handling.
- [ ] Add trash, version history, retention controls, and restore with deliberate destructive-action UI.
- [ ] Separate read-only app keys from write/admin credentials and record audit events.

Exit: interrupted operations can recover; users can undo supported changes; no source deletion occurs before destination verification.

## Milestone 5 — integrations and personal vault (0.7.x–1.0)

- [ ] Add expiring shares and dedicated read-only API scopes for Peri/Aph/future apps.
- [ ] Decide Windows integration: installable web app, desktop companion, or mounted-client workflow.
- [ ] Add scheduled verified backups and catalog/config recovery drills.
- [ ] Design a separate client-encrypted vault with independent recovery keys and documented preview limitations.
- [ ] Add optional public-domain delivery through Cloudflare with suitable media/bandwidth terms.
- [ ] Evaluate OneDrive integration and alternate S3-compatible providers without promising universal feature parity.

Exit: stable documented API, reproducible deployment, recoverable data/configuration, and tested access boundaries.

## Definition of done for every milestone

- [ ] User-visible behavior demonstrated with representative files.
- [ ] Meaningful automated checks and applicable manual checks pass.
- [ ] Public/private access verified; secrets excluded from artifacts.
- [ ] Changelog/version log updated; rollback and migration implications documented.
- [ ] Known limitations stated; planned features are not represented as complete.
