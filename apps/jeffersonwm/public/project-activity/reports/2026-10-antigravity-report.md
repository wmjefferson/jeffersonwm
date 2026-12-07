# Platform Development Report — October 2026

This report provides a comprehensive summary of all feature development, system improvements, UI refinements, and operational work completed across the platform during the month of October 2026. October brought significant platform maturation: the birth of two new applications (Pygmalion bringing native Google TV hardware integration and Scallions providing a minimalist California seasonal calendar), the introduction of a Markdown-powered "Singles" page generator in JeffersonWM, standalone modifier-only key mapping and single-file packaging for Lionfish, account-scoped sharing controls in Perihelion, and a major recovery and parallelization of the platform service launcher.

---

## 📺 Pygmalion — Google TV Alarm & Ambient Media Hub (NEW)

### 1. Pygmalion (New App Launch)
* **Purpose & Architecture:** Scaffolded and launched Pygmalion, a native Google TV alarm system and media streaming hub engineered specifically for TCL Android TV displays and the JeffersonWM platform ecosystem. The source is organized under `jeffersonwm/apps/pygmalion` with an assembled 16.8 MB debug APK.
* **Deep Standby Wake Pipeline:** Overcame TV low-power standby and Doze restrictions by implementing `AlarmManager.setAlarmClock()`. Combined with `SCREEN_BRIGHT_WAKE_LOCK`, `ACQUIRE_CAUSES_WAKEUP`, `setShowWhenLocked(true)`, and `setTurnScreenOn(true)` window flags, the system reliably pierces deep standby to ignite the physical display at wake time.
* **Jetpack Compose for TV Interface:** Built a 100% remote-friendly 10-foot television interface using Jetpack Compose for TV. `MainActivity.kt` provides remote D-pad navigation for time adjustments (+/- 1 hr, +/- 5 min), audio source selection, and an immediate "Test Alarm Now" trigger. `AlarmActivity.kt` renders fullscreen high-resolution wallpapers, a contrast dimming scrim, large live clock typography, and D-pad Dismiss and Snooze (9 min) buttons.
* **Gentle Wake Audio Engine:** Foreground audio service (`AlarmAudioService`) utilizing Jetpack Media3 (ExoPlayer) with full audio focus handling, looping, and an automated 30-second volume fade-in (5% to 100%) for gentle waking. The engine supports dual audio modes: live web streaming (HTTP/HTTPS) or bundled local audio fallback (`res/raw/default_alarm.wav`).
* **Express Companion Media Server:** Built an Express media backend (`server.ts`, port 8055) serving custom audio streams, 4K wallpapers, video backdrops, and media query endpoints from dedicated drop folders.
* **Platform Integration:** Reserved the `pygmalion` URL slug in `jeffersonwm/reserved-urls.txt`, configured `pygmalion.code-workspace`, wired central build-stamp scripting, compiled cleanly with Gradle 9.1.0 on Android SDK 36, and posted a launch announcement to the live Feed API.

---

## 🥗 Scallions — Seasonal Produce, Calendar & Words of the Day (NEW)

### 2. Scallions (v0.1.0 to v0.2.0)
* **App Inception & Architecture:** Conceived, scaffolded, and deployed Scallions (`apps/scallions`) live to production at `https://jeffersonwm.com/scallions/`. Originally prototyped as a blank centered text page, it evolved into an elegant, California-focused seasonal directory.
* **Dynamic Typeface Randomization:** All seasonal entries query the curated platform `widget_fonts` MySQL database on page mount, dynamically styling each list item with a randomly chosen font from the approved platform font pool.
* **Minimalist Seasonal Directory:** Displays a clean, alphabetized vertical directory of fruits, vegetables, holidays, moon phases, and sports seasons currently in season in California. Clicking any item opens an uncluttered modal popup detailing approximate start and end dates.
* **Daily Words of the Day Migration:** Migrated daily vocabulary terms out of the JeffersonWM homepage widget and directly into Scallions. Vocabulary words are interleaved alphabetically with seasonal produce items. In the item modal, the vocabulary term is presented as clean text while the publication name acts as an external link leading directly to the official Word of the Day page (Merriam-Webster, The New York Times Learning Network, Wiktionary, Vocabulary.com, Wordnik, and Dictionary.com).
* **Caching & Performance:** Implemented a rolling 15-minute server cache TTL (`WOTD_CACHE_TTL_MS = 15 * 60 * 1000`) with fresh-fetch query support (`?fresh=1`) to eliminate stale day-lock mismatches. Integrated browser `sessionStorage` caching to prevent initial render flashing, and deployed service worker `scallions-cache-v2` with network-first navigation handling.
* **Publishing & Infrastructure:** Created `publish-scallions.mjs`, configured Cloudflare tunnel routing, added Scallions to the JeffersonWM home navigation directory with version badge, and added dedicated VS Code tasks for `scallions server` and `scallions tunnel`.

---

## 🦁 Lionfish — USB Keypad Interceptor & Macro Automation

### 3. Lionfish (Enhancements & Single-File Deployment)
* **Modifier-Only Key Mappings:** Added support for mapping physical keypad keys directly to standalone modifier keys (`Ctrl`, `Shift`, `Alt`, `Win`) without requiring a secondary target character. Added `(None)` to the target key dropdown and a one-click `✕ Clear` button.
* **Hardware Hold-and-Release Dispatch:** Implemented an active key tracking state machine (`_activeDownKeys`) in `MappingEngine.cs` and `InputSimulator.cs`. Pressing and holding a physical keypad key mapped to a modifier asserts the Windows modifier state down until physically released, enabling natural Shift-typing, Ctrl-clicking, and Alt-dragging on secondary pads.
* **Interactive Keymap Reordering:** Added `▲` and `▼` sequence adjustment buttons to each mapping row in `KeyMapView.xaml`, allowing users to order mappings visually according to physical layout. Sequence shifts automatically auto-persist to `%APPDATA%\Lionfish\profiles\`.
* **Dark Theme & Fluent Scrollbars:** Resolved white scrollbar and background bleed regressions in Dark mode across views and card containers, ensuring consistent dark elevation borders and muted surfaces.
* **Single-File Release Deployment:** Compiled a single-file Release binary (`Lionfish.exe`), applied Authenticode developer code signing to eliminate Windows 11 Smart App Control hurdles, and deployed cleanly to `%LOCALAPPDATA%\Programs\Lionfish\Lionfish.exe` with desktop shortcut alignment.

---

## 🌐 JeffersonWM Home — Singles Pages, Typography & Widget Engine

### 4. JeffersonWM Home & Widget (v0.3.2 to v0.4.0)
* **Singles Pages Engine:** Extended the widget engine into a standalone page creator managed from a new "Singles" tab on `/account/widget/`. Backed by MySQL `widget_singles` and full REST API CRUD endpoints (`/api/widget/singles`), administrators can create, edit, and publish custom single-page sites.
* **Rich Text / Markdown Editor:** Upgraded the Singles content composer to a full Feed-style Write/Preview tabbed editor with an inline formatting toolbar supporting headings (`H`), bold, italics, unordered/ordered lists, blockquotes, code, and external links.
* **Scholarship Shell Alignment:** Adapted the design language of `https://jeffersonwm.com/scholarship/` into a reusable public layout shell (`/<slug>/`) featuring `Young Serif` title hierarchy, `IBM Plex Sans Condensed` card headings, formatted Markdown body rendering, and optional bottom site links.
* **Page Availability & Silent 404:** Added `is_active` toggles across database, API, and UI. Inactive pages are gracefully removed from public access without data loss. Public single pages verify status prior to rendering (`visibility: hidden` until confirmed), preventing flash-of-unauthenticated-content before redirecting inactive or missing pages to `/404.html`.
* **Reserved URLs Protection:** Established a centralized `reserved-urls.txt` protecting core system routes (`/account/`, `/development/`, `/project-activity/`, app slugs) from single-page slug collisions, with real-time UI validation feedback.
* **Widget Typography Dashboard Overhaul:** Reorganized the `/account/widget` typography toolbar into a unified 8-pill multi-select filter group (`[Active]`, `[Hidden]`, `[Widget]`, `[Billionaire]`, `[Scallions]`, `[Latin]`, `[Symbols]`, `[Modified]`). Added `latin_variant` and `is_symbol` flags to MySQL `widget_fonts`, removed obsolete Latin card checkboxes in favor of inline `(Latin)` / `(Symbol)` cues, and added dirty-state tracking with client-side fallback sets.
* **Seasons Month-Aware Date Picker:** Upgraded the Add/Edit Season Item modal with interactive selection boxes for Mid-month (15th), End of Month (dynamically calculated last day: 31, 30, or 28/29), and month-clamped Specific dates. Added US Government Fiscal Year Start/End, astronomical moon phases, zodiac signs, and relative single-day holiday timing ("Tomorrow", "Today", "Yesterday").
* **Homepage Widget Streamlining:** Removed daily words, typeface rows, and font selection controls from the JeffersonWM homepage widget, allowing the primary card to focus strictly on greeting, time, location, date, and live weather.
* **Word of the Day Expansions:** Added the official New York Times Learning Network Word of the Day RSS feed and Wordnik API key integration (via secure runtime environment variable `WORDNIK_API_KEY`), complete with consolidated source attribution on `/privacy/`.
* **Layout Stability:** Declared `scrollbar-gutter: stable; overflow-y: scroll;` globally across the widget page to eliminate horizontal layout shifts when toggling tabs.

---

## 🔐 Auth — Central Account & Identity Service

### 5. Auth JeffersonWM (v0.5.3, Layout Refinements & Identity Governance)
* **Perihelion-Aligned Design Polish:** Flatted standard Auth cards, panels, and identity containers so routine administrative content lives directly on the shared page field. Standardized page headings and account names on Perihelion's visual rhythm: Inter Tight, 24px, bold uppercase with tight tracking, and added a 16px frame inset preventing content overlap with fixed gutter rules.
* **Account Lifecycle Badges:** Added visible lifecycle status tags immediately adjacent to each account title: `(Registered)`, `(Approved)`, `(Blocked)`, or `(Deleted)`.
* **Logon & Session Auditing:** Accounts view now surfaces real-time logon state, status recorded timestamp, and active session count. Session management enforces a 30-day lifetime with `Secure`, `HttpOnly`, and `SameSite=Lax` cookies scoped to `.jeffersonwm.com`, with instant revocation on block, deletion, or logout.
* **App Membership List Presentation:** Rebuilt the granted apps column as an inline wrapped paragraph list. App links wrap cleanly between whole site names rather than hyphenating words, maintaining consistent spacing without extending link underlines through separator gaps.
* **Information Density & Options Tab:** Rebalanced account list view into three equal columns: Account Details, Apps, and Owner Notes. Converted Options into a tabbed interface housing Export Activity, Export Notifications, Change Username, and Change Password panels. Consolidated repeated notification logs.
* **Central Membership Governance:** Removed public, unauthenticated surfaces (Dooky Detective, Jeffershizzle, Tourbillion, WMJefferson, Feed, and JeffersonWM Home) from Central Auth membership management, preserving central accounts solely for apps requiring authenticated access.

---

## 📸 Perihelion — Archive & Gallery Intelligence

### 6. Perihelion (v1.9.2)
* **Account-Specific List & Tag Sharing:** Advanced Perihelion toward a fully account-aware private archive. Legacy lists and tags are partitioned as `wm`-owned and private by default. Added owner access controls in Options with three sharing modes: Private to owning account, Shared to all approved accounts, or Shared to specific selected accounts.
* **Lightweight Tag Sharing Layer:** Implemented a non-destructive JSON metadata layer for tag sharing, allowing regular users to see their own tags plus explicitly shared tags, while the Owner retains aggregate management access.
* **Mixed Folder Permission Badging:** Added a visual `Mixed` badge on folder cards when child folder access rules contain both allow and block states, surfacing inherited permission complexity without requiring manual deep inspection.
* **Max Mode Selection Interaction:** Improved Max Mode image selection ergonomics: checkboxes remain hidden by default, appearing only on card hover or keyboard focus, and lock into visible active state once selected.
* **Role Terminology Alignment:** Updated all visible labels across account and folder-permission modals to match the platform-wide `Owner`, `Admin`, and `User` convention.

---

## 📰 Feed — Release Stream & Micro-Log

### 7. Feed (v0.2.11 to v0.2.12)
* **Pinned Entries Reordering:** Added backend persistence and frontend controls (`▲` and `▼` movement buttons positioned inline beside Share) allowing signed-in administrators to customize the visual sequence of pinned release entries independently of timestamp.
* **Footer & Credit Alignment:** Restyled the common footer to bottom-left placement with an explicit link to `https://jeffersonwm.com` and separate GitHub repository links.
* **Network & Publishing Reliability:** Reconciled client build sources, synchronized local and server backend directories, and validated the FTP deployment pathway against live production.

---

## 📚 Stallioneer — Book Inventory & Cataloging

### 8. Stallioneer (Stabilization Checkpoint)
* **Stabilization Milestone:** Transitioned Stallioneer from rapid structural feature development into a stable maintenance and polish lifecycle.
* **Architecture Clarification:** Folded bulk inventory actions directly into the main Inventory surface, established Control as the dedicated home for tags, collections, and locations, and focused Options around theme, export, and delete safety.
* **UI & Visual Polish:** Extended consistent Dark mode styling across the shell and control panels, improved tag badge legibility, and integrated a reusable placeholder asset for missing book covers.
* **Database & Publish Safety:** Secured the publishing and live-copy workflow to protect the production SQLite database during updates.

---

## 🎓 I Went to City — CCSF Microsite (Parked)

### 9. I Went to City (ccsf)
* **Project Scaffolding:** Scaffolded a standalone Vite/React client and Express backend under `apps/iwenttocity` with automated publish scripts (`publish-iwenttocity.mjs`) to ASO and server-runtime targets.
* **Concept & Parked Status:** Conceived as an unofficial civic enrollment and inspiration microsite for City College of San Francisco. Following initial prototyping, the project was intentionally paused and safely parked.
* **Safe Archival & 404 Routing:** Added public `.htaccess` rules returning `404 Not Found` for `https://jeffersonwm.com/iwenttocity/`, moved server artifacts out of the public distribution directory, and archived a complete development snapshot zip at `\\JEFFERSHIZZLE-D\Dotcoms E\other\snapshots\iwenttocity\iwenttocity-paused-20261011-212908.zip`.

---

## ⚙️ Platform Infrastructure & Operations

### 10. Platform Service Launcher Terminal Recovery
* **Windows Terminal Collision Resolution:** Diagnosed and repaired a severe service initialization failure where 26 backend servers and Cloudflare tunnels failed to launch following a reboot. Traced the issue to Windows Terminal (`wt.exe` v1.25+) parsing semicolons as pane delimiters (triggering `0x80070002`), while escaped semicolons caused PowerShell syntax errors.
* **VS Code Integrated Terminal Migration:** Migrated all 26 workspace tasks in `dotcoms-code-workspace.code-workspace` from external Windows Terminal windows to VS Code integrated terminal tabs (`powershell.exe`) executing directly in the editor dock on `E:\`.
* **Parallel Orchestration:** Corrected compound launcher tasks (`start all services`, `start servers only`, `start tunnels only`) from sequential execution to parallel execution (`dependsOrder: "parallel"`), enabling all 28 services (including the new Scallions server and tunnel) to boot concurrently.
* **Process Termination Regex Fix:** Corrected escaping defects in `stop servers` and `stop tunnels` to ensure clean process termination during restarts, and suppressed terminal environment change warning badges.

### 11. Machine-Readable Identity & Search Layer
* Published a standardized public identity layer on `https://jeffersonwm.com` including `robots.txt`, `sitemap.xml`, `llms.txt`, and `about-for-ai.md` to provide unambiguous guidance for search engines, crawlers, and AI systems.

### 12. Minimal Analytics Consent Gate
* Audited public sites for cookies and tracking. Standardized Google Analytics (`G-V3NQ37RBWY`) across Tier 1 public surfaces (WMJefferson, Dooky Detective, Jeffershizzle) while deferring script execution until explicit visitor opt-in via a minimal gutter prompt (`Analytic Cookies: (Yes) (No)`). Kept authentication and session cookies strictly partitioned from analytics preferences.

### 13. Universal Role Terminology Normalization
* Standardized user permission roles across the platform. Deprecated legacy labels `preferred admin` / `pref admin` and `regular admin` / `reg admin`, standardizing universally on **Owner**, **Admin**, and **User** across Auth, Perihelion, Stallioneer, and documentation.

---

## 📈 October Version Registry

| Application | Active October Version | Primary October Changes |
| :--- | :--- | :--- |
| **Pygmalion** | `v0.1.0` (Android `1.0.0`) | New Google TV alarm & media streaming hub, deep standby wake, Jetpack Compose for TV, ExoPlayer fade-in |
| **Scallions** | `v0.2.0` | New California seasonal directory, dynamic font randomization, WOTD integration, date popup modals |
| **Lionfish** | current build | Standalone modifier-only mappings (`Ctrl`/`Shift`/`Alt`), hardware hold/release dispatch, keymap reordering, single-file exe |
| **JeffersonWM Home** | `v0.4.0` | Markdown-powered Singles pages engine, typography dashboard filter overhaul, Season item date picker, WOTD cleanup |
| **Auth** | `v0.5.3` | Flatter Perihelion-aligned layout, lifecycle badges, logon auditing, wrapped app links, tabbed Options |
| **Perihelion** | `v1.9.2` | Account-specific list & tag sharing, mixed folder permission cues, Max Mode hover selection, Owner/Admin role polish |
| **Feed** | `v0.2.12` | Manual pinned entry reordering (`▲`/`▼`), updated footer links to jeffersonwm.com, synchronized share build |
| **Stallioneer** | stabilization | Maintenance milestone, clarified Control vs Options, placeholder book covers, SQLite publish protection |
| **I Went to City** | parked | Initial prototype built, parked with 404 routing, complete snapshot archived to server share |
| **Billionaire** | `v0.3.0` | Stable — no functional changes this month |
| **Battalion** | `v1.3.0` / Android `v1.0.0` | Stable — no functional changes this month |
| **Dooky Detective** | `v0.0.8` | Added minimal analytics consent prompt; FTP publish route pointed to direct hostname |
| **Jeffershizzle** | `v0.2.1` | Added minimal analytics consent prompt; stable archive serving |
| **WMJefferson** | current build | Added minimal analytics consent prompt; standardized identity and DNS |
| **Tourbillion** | `v0.1.1` | Settings panel click-outside dismissal polish, persistent screensaver mode |
