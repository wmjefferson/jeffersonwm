# Platform Development Report — November 2026

I'm in school full-time right now and really enjoying the material — painting, photography, marketing, history, and astronomy — and I'm looking forward to finishing finals in the third week of December.

This report provides a comprehensive summary of all feature development, system improvements, UI refinements, and operational work completed across the platform during the month of November 2026. November featured the launch of two major new tools — **Gazillions** (a Manifest V3 Chrome/Edge image-intake extension reaching v0.2.0) and **Tylion** (a Backblaze B2 read-only cloud library built to v0.2.4 and intentionally archived once Google AI Pro 5 TB storage became the preferred immediate backup workflow) — alongside a ground-up rebuild of **Clionidae (Clio)** as a multi-draft design laboratory, the migration of **Dooky Detective** back to unified home-server media hosting, deterministic image sequencing across **Aphelion** and the shared **Merged** library, and targeted updates across JeffersonWM Home, Lionship, Millionfold, Perihelion, Scallions, Feed, and Auth.

---

## 🦁 Gazillions — Browser Image Intake Extension (NEW)

### 1. Gazillions (v0.1.0 to v0.2.0)
* **Extension Inception & Queue Workflow (v0.1.0):** Built and packaged a local unpacked Manifest V3 Chrome/Edge extension (`apps/gazillions`) for collecting direct web-image URLs into a persistent browser-local queue (`queue.html`, `queue.js`, `queue.css`, `background.js`, `page-context.js`). Added right-click context-menu collection for images, direct-image links, and non-link gallery controls without interrupting active browsing, plus URL validation that surfaces failed links with explicit failure reasons, select/deselect-all controls, individual downloads, and local ZIP batch packaging.
* **Source Adapters (Artvee & NYPL IIIF):** Implemented an Artvee adapter resolving public Standard download controls to signed full-resolution JPEGs rather than modal previews, and discovered the public IIIF presentation manifest endpoint for NYPL Digital Collections (`api-collections.nypl.org/manifests/{uuid}`) to extract direct `images.nypl.org` JPEG masters from viewer frames.
* **Persistent Download History & Pagination (v0.2.0):** Recorded all completed direct and ZIP downloads permanently in `chrome.storage.local`. Added batch and single-item re-queueing, CSV/JSON export, clearing of the active queue without erasing history, and configurable 50/100/200 item pagination with persisted page-size preferences and top/bottom navigation bars.
* **URL Rewrite Rules Engine:** Built a regex and plain-text transformation pipeline with optional domain restrictions, raw JSON slash unescaping (`\/` -> `/`), an interactive URL Rule Tester, `Rewritten` badge indicators, HTTP 404 fallback to original URLs, and built-in presets for NYT `superJumbo`, TIME/WordPress dimension stripping, TIME Next.js (`w=1080` preserving `q`), `quality=75 -> quality=100`, `&auto=avif -> &auto=jpeg`, and Next.js `/_next/image` unwrapping.
* **Background Service Worker Thumbnail Pipeline:** Eliminated severe history-page load lag caused by multi-megabyte master images and cross-origin canvas tainting. Moved thumbnail generation (`generateThumbnailFromUrl` via `createImageBitmap` and `OffscreenCanvas`, ~1.5 KB JPEG 65% at 96×72 px) into `background.js` using extension host permissions, backed by `chrome.downloads.onChanged` auto-capture, on-demand/backfill message handlers (`history:request-thumbnail`, `history:backfill-thumbnails`), smart derived CDN preview patterns, and an instant inline SVG placeholder (`PLACEHOLDER_THUMBNAIL`) so master images never load into history `<img>` tags.
* **Live Domain Search & Direct Links:** Added an in-memory history cache (`cachedHistory`) with 35ms debounced 60fps search, a clear button (`×`), a dynamic `#history-domain-filter` dropdown with per-domain item counts, clickable `.history-domain-pill` card tags, `domain:`/`site:` search syntax, collapsible "Add Direct URLs" accordion (`<details>`), and direct full-resolution `Open ↗` links on previews, filenames, and URLs.
* **Monorepo Build & Packaging Integration:** Added `apps/gazillions/package.json`, `scripts/sync-manifest.mjs`, and native `node:zlib` zip packager `scripts/pack.mjs` (`gazillions-v0.2.0.zip` / `gazillions.zip`), and registered Gazillions across root `package.json` (`build:gaz`, `version:patch:gaz`), `versions.mjs`, `logged-build.mjs`, `version-and-log.mjs`, and `versions.json`.

---

## ☁️ Tylion — Cloud File Library & Storage Archive (NEW & Archived)

### 2. Tylion (v0.1.0 to v0.2.4, Archived Nov 27)
* **Read-Only Backblaze B2 Foundation (v0.1.0):** Designed and integrated `apps/tylion` as a general-file cloud browser powered by read-only Backblaze B2 S3-compatible buckets (`Dooky` photos 01–06 and private scans/artwork), complete with pagination, image previews, access policy tests (`access.test.ts`, `auth-routing.test.ts`), deployment scripts, and architecture/roadmap documentation.
* **Central Auth & Private Access Hardening (v0.2.0–v0.2.4):** Connected JeffersonWM Central Auth (`auth-jeffersonwm` v0.5.4) for fail-closed session verification, owner-only scans unless explicitly granted, two-minute signed download/preview links, shared-session sign-out revoking central Auth sessions, omission of private collection metadata from unauthenticated discovery, and port reassignment (`8160` -> `8170`) to avoid colliding with Scallions (`8160`).
* **All-Private Bucket Verification (v0.2.4):** Locked both B2 collections to `allPrivate`, replaced the anonymous public library screen with a sign-in gate, and verified unsigned requests fail with HTTP 401 while signed byte-range requests return HTTP 206.
* **Intentional Archival for Google Drive Workflow:** Following acquisition of Google AI Pro (5 TB), prioritized Google Drive's browser interface for organizing files and assembling a complete cloud backup collection. Cleanly archived Tylion on November 27 with local/server `ARCHIVED` markers, startup guards, launcher/task exclusions, disabled workflow (`tylion.yml.disabled`), verified server shutdown receipt (`E:\tylion\archive-complete.txt`), retained private B2 data, and a published Feed entry (`#entry-679965`).

---

## 🧪 Clionidae (Clio) — Ground-Up Draft & Design Staging Hub

### 3. Clionidae (`clionidae` v0.1.0 Rebuild)
* **Staging Hub Initialization:** Rebuilt standalone Clionidae (`clionidae/`) from scratch starting November 3 as a pre-publishing design laboratory and draft staging hub (`server.ts`, `data/drafts.json`, `src/views/`, `src/drafts-react/`, `src/templates/`, `drafts-raw/`), supporting both React SPA drafts and static HTML prototypes.
* **Layout & Sandbox Exploration:** Iterated through directory layouts — from a 4-column cascading hierarchy with matched-height vertical dividers and 11 live-site sandbox clones (`DevSandboxViewer.tsx`), through a consolidation into core design-system templates (`PeriAuthTemplate.tsx`, `JeffwmHomeListTemplate.tsx`, `AphelionTemplate.tsx`, `JeffwmHomeTemplate.tsx` with 25 Perihelion sample assets), to a streamlined 2-column flat directory with inline `Add Draft` and `Move`/`Done` drag-and-reorder controls.
* **Experimental Typographic & Draft Templates:** Built dedicated draft experiments inside Clio:
  * **Jeffersons (`JeffersonsTemplate.tsx`):** Cal Sans 50%-width responsive typographic draft (originally prototyped as `DicksTemplate` and renamed Nov 21).
  * **Meds (`MedsTemplate.tsx`):** McCann-style massive randomized continuous space-free medication typography with variable line heights, gutter-flush fit, and fixed banners displaying the open draft name.
  * **Aph Construction (`AphConstructionTemplate.tsx`):** Borderless `#FAFAFA` arrival/under-construction prototype featuring the Bluebills header, 50% sharp image container, `"You have reached..."` caption, and randomized asset loader across 24 paired images in `public/reached/` and `1024/`.

---

## 🕵️ Dooky Detective — Home-Server Hosting Cutover

### 4. Dooky Detective (`v0.1.2` Cutover & Library Maintenance)
* **Unified Home-Server Cutover:** Resolved a split-hosting bug where 150 public folder 06 image URLs returned gallery HTML from ASO instead of JPEGs. Switched `dookydetective.com`, `www.dookydetective.com`, and `api.dookydetective.com` to resolve gallery, media catalog, photos, posters, and videos directly through the home-server Cloudflare tunnel on port `8020`.
* **Live Media & Streaming Verification:** Configured `server.ts` media base to `https://api.dookydetective.com` and verified 1,639 photos, 19 videos, 19 posters, MP4 byte-range seeking, and all three `/health` endpoints.
* **Home-Only Publish Workflow & Consent Preservation:** Updated `scripts/publish.mjs` to build and sync both frontend and backend directly to the home server while preserving the live minimal analytics-consent script (`public/analytics-consent.js`), verified both standard and `--skip-build` test runs, and posted Feed note `#entry-680266`.

---

## 🖼️ Aphelion & Shared Image Libraries — Physical Direction & Sequencing

### 5. Aphelion (`v0.8.1`) & Shared `images/Merged` Maintenance
* **Physical Merchandise Shift & Target Update:** Received initial printed Aphelion postcards in the mail (Nov 7), shifted Bluebills/Aphelion branding focus toward physical merchandise, and bumped Aphelion to `v0.8.1` with quick UX adjustments and `DEFAULT_TARGET_COUNT` raised from `4,506` to `6,389`.
* **Deterministic Intake & Sequencing Pipeline:** Built a structured CLI script suite (`reconcile-keep03.mjs`, `prune-new-by-source.mjs`, `prune-new-by-history.mjs`, `organize-new-hex.mjs`, `stage-sequence-tail.mjs`, `sequence-block-06.mjs`, `sequence-new-block-07.mjs`, `merge-image-libraries.mjs`) and documented the intake rules in `apps/aphelion/docs/image-intake-workflow.md`.
* **10,044-Image Intake & Catalog Verification:** Compared a 10,044-PNG Keep export by exact filename and SHA-256 history against prior archives, isolated 104 genuinely new PNGs, sequenced them into `08 - 04877-04980`, retained 9,940 older PNGs in `00 - NEW`, and verified contiguous numbering `00001–04980`.
* **Shared `images/Merged` Reorganization:** Byte-compared 7,003 filename-collision groups on the `Dotcoms E` share, preserved 12,622 distinct assigned images (including 127 numbered-suffix disambiguations), isolated 7,114 redundant identical copies into `00 - Duplicates` for manual review, removed 43 empty folders, combined `01`–`09` into `01-09`, and moved remaining leftovers into `00 - OTHER`.

---

## 🌐 JeffersonWM Home, Lionship, Millionfold, Perihelion & Ecosystem Updates

### 6. JeffersonWM Home (`v0.4.0`), Feed (`v0.2.13`) & Scallions (`v0.2.1`)
* **JeffersonWM Home Name Rotation & Widget Streamlining:** Added randomized display-name pairing on load (`index.html`), cycling across 20 first-name variants (`Bil`, `Bill`, `Billiam`, `Will-Michaelson`, etc.) and 6 last-name variants (`Jefferson`, `Jefssen`, etc.) — 120 combinations — while keeping canonical metadata, structured data, and footer attribution fixed to `William Jefferson`. Relocated and hid the homepage widget container while preserving the implementation, and wired `/analytics-consent.js` onto JeffersonWM Home and Feed (`#analytics-consent`).
* **Project Activity & October Reports:** Published the October 2026 Antigravity and Codex reports to Project Activity (Nov 8) and announced the release on Feed.
* **Scallions (`v0.2.1`) & Feed (`v0.2.13`):** Wired Scallions' `/api/words` Words of the Day proxy (`server.ts`, 10-minute cache TTL) and full client WOTD interleaving, `sessionStorage` caching, and publisher-linked popups (`src/App.tsx`); built and logged Feed `v0.2.13` for pinned notes and weekly summaries.

### 7. Lionship — Bookmarks Collection
* **Bookmarks View & API (`apps/lionship`):** Added a dedicated `#bookmarks` surface alongside Links with List and Gallery views, 14 starter bookmarks and icon assets (`public/bookmarks/`), global vs. personal visibility scoping, Express/MySQL CRUD endpoints (`/api/bookmarks`), and Central Auth audit logging (`lionship.bookmark_created`, `lionship.bookmark_updated`, `lionship.bookmark_deleted`).

### 8. Millionfold — Workspace Ergonomics & Hover Hints
* **Expanded Controls & Tooltips (`apps/millionfold`):** Widened the left configuration panel from `320px` to `576px` and introduced `HoverHint.tsx` to wrap every input, output, write mode, duplicate-resolution, format, pipeline step, and rename-rule control with contextual hover/focus tooltips.

### 9. Perihelion, Auth (`v0.5.4`), Pygmalion, Lionfish & Stallioneer
* **Perihelion Staging Refinements:** Updated `StagingView.tsx` and `App.tsx` so Resize Dimensions and Compress File Size toggles default to collapsed, added a `Back` navigation button to return to the gallery, updated `Clear Selection` / `Clear All` to actively unstage selected files, and tightened `Select All` toggle state.
* **Auth (`v0.5.4`):** Registered `Tylion` in `DEFAULT_APPS` (`server.ts`) and `PLATFORM_SITES` (`src/App.tsx`), flattened account/activity containers with a 16px frame inset, and removed `scrollbar-gutter: stable` from `index.css`.
* **Pygmalion, Lionfish & Stallioneer:** Continued stop-and-go TV UI/emulator testing in Pygmalion with populated `public/media/audio` and `wallpapers` assets; tracked Windows SmartScreen executable blocking on Lionfish (`Nov 17`) for future code-signing review; added `ANY | ALL` match mode toggling in Stallioneer (`Index.cshtml`).

---

## 📈 November Version Registry

| Application | Active November Version | Primary November Changes |
| :--- | :--- | :--- |
| **Gazillions** | `v0.2.0` (new) | Manifest V3 extension launch, Download History, pagination, URL Rewrite engine, NYPL IIIF, background `OffscreenCanvas` thumbnails, domain search, monorepo build/pack scripts |
| **Tylion** | `v0.2.4` (new, archived) | Read-only B2 cloud library, Central Auth gate, two-minute signed links, `allPrivate` buckets; cleanly archived Nov 27 in favor of Google Drive 5 TB workflow |
| **Clionidae (Clio)** | `v0.1.0` rebuild | Ground-up staging hub rebuild: directory manager, sandbox cloning/refinement, `Jeffersons`, `Meds`, and `Aph Construction` draft templates |
| **Dooky Detective** | `v0.1.2` | Home-server media hosting cutover via Cloudflare tunnel, unified `https://api.dookydetective.com` URLs, home-only `publish.mjs` preserving consent |
| **Aphelion** | `v0.8.1` | Physical postcard direction, target count update (`6,389`), deterministic intake/prune/sequence CLI suite, 104 new PNGs sequenced through `04980` |
| **Auth / Multimillion** | `v0.5.4` | `Tylion` app registration, flattened account/activity layout, 16px frame inset |
| **Feed** | `v0.2.13` | Pinned notes and weekly summaries build, `#analytics-consent` container hook |
| **Scallions** | `v0.2.1` | `/api/words` proxy and client WOTD interleaving, `sessionStorage` caching, modal publisher links |
| **JeffersonWM Home** | `v0.4.0` | Randomized display-name combinations (120 pairs), widget relocation/hiding, `/analytics-consent.js`, October reports published |
| **Lionship** | `v1.1.4+` | New `#bookmarks` section with List/Gallery views, icon assets, scoped MySQL CRUD API, and Auth logging |
| **Millionfold** | `v0.1.5+` | Widened `576px` left panel and `HoverHint` contextual tooltips across all pipeline/rename controls |
| **Perihelion** | `v1.9.2+` | Staging default-collapsed transforms, `Back` button, unstage-on-clear behavior, shared `Merged` library cleanup |
| **Pygmalion** | `v0.1.0` | Stop-and-go TV emulator visual verification, media audio/wallpaper population |
| **Stallioneer** | `v0.1.4+` | `ANY / ALL` match mode option |
| **Lionfish** | current build | SmartScreen signing investigation for standalone executable |
| **Billionaire** | `v0.3.0` | Stable — no new changes this month |
| **Battalion** | `v1.3.0` / Android `v1.0.0` | Stable — no new changes this month |
| **Jeffershizzle** | `v0.2.1` | Stable — no new changes this month |
| **Tourbillion** | `v0.1.3` | Stable — no new changes this month |
| **Vermilion** | `v1.3.1` | Stable — no new changes this month |
| **I Went to City** | parked | Remains paused behind 404 with snapshot |
