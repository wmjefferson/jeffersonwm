# Platform Development Report - October 2026 (Codex)

*Generated: 2026-11-08*

---

## Scope

This report covers Codex-assisted platform development from October 1 through October 31, 2026. Primary source material includes the dated action checkpoints under `other/actions`, October Feed release seeds, build/publish records, and the related conversation handoffs. The month was less about one monolithic application release and more about strengthening the platform's operating model: private account boundaries, public identity and consent, reliable local/server workflows, and several new focused application surfaces.

---

## Executive Summary

October 2026 was a consolidation-and-expansion month. Perihelion became meaningfully more account-aware: lists and tags now have explicit ownership and controlled sharing rules rather than inheriting the older single-owner assumptions. Auth continued becoming the central administrative spine, with safer production environment conventions, verified notification email delivery, stronger account/status presentation, and more deliberate membership boundaries.

JeffersonWM Home and its widget system saw the largest sustained feature pass. The typography dashboard was reorganized around useful state filters rather than historical rounds; the Seasons tools gained calendar-aware editing; and the new Singles system turned the scholarship-style page into a reusable lightweight page engine with Markdown, availability controls, reserved URLs, and silent 404 behavior. Scallions launched as a deliberately small seasonal directory, then became the appropriate home for the platform's daily-word experience.

The month also added Pygmalion, a native Google TV wake-alarm and media hub, and moved Lionfish forward with modifier-only mappings, hold-and-release interception behavior, persistent keymap reordering, and a complete dark-mode cleanup. I Went to City demonstrated the full Vite/React, Express, notification, tunnel, and publish pattern, then was intentionally parked behind a 404 with a snapshot when the original assignment expired.

At the platform level, the public identity layer and limited analytics rollout matured into an explicit consent model. A major Windows Terminal/workspace-task failure after a restart was traced to command parsing and task orchestration, then resolved with integrated-terminal process tasks, parallel service startup, corrected stop scripts, and Scallions added to the launcher system.

---

## Thread Inventory

| Thread | App(s) | Key Outcome |
| :--- | :--- | :--- |
| Platform identity and analytics | JeffersonWM, public sites | Identity files published; limited analytics and later explicit consent gates |
| Private archive sharing | Perihelion | Account-owned lists/tags with private, all-account, and selected-account sharing |
| Auth email and environment safety | Auth | SMTP verified; live-server startup and secret boundaries clarified |
| I Went to City | New microsite | Vite/Express/email-interest foundation built, published once, then intentionally parked |
| Widget typography | JeffersonWM Home | Multi-select filters, Latin/symbol metadata, improved toolbar and database support |
| Scallions launch and expansion | Scallions | California seasons directory, typographic presentation, words-of-the-day integration |
| Auth and Feed maintenance | Auth, Feed | Account layout, tabbed options, consolidated notifications, persistent Feed pin order |
| Lionfish keymaps | Lionfish | Modifier-only mappings, physical hold/release behavior, reordering, dark styling |
| Widget Singles and Seasons | JeffersonWM Home | Standalone page engine, Markdown editing, availability controls, smarter date controls |
| Service launcher recovery | Platform | Integrated-terminal task suite, parallel startup, corrected stop behavior |
| Pygmalion launch | Pygmalion | Native Android/Google TV alarm and local media hub scaffolded and compiled |
| Cross-site maintenance | Feed, Perihelion, Tourbillion, Auth | Targeted polish and clearer central-membership boundaries |

---

## Perihelion

Perihelion's October work was about making a personal archive safely multi-account without turning it into an accidental shared drive. Existing lists were normalized as `wm`-owned and private by default. New lists and tags now belong to their creating account, while the owner can explicitly select whether a list or tag remains private, is shared with every approved account, or is shared with named accounts only.

The implementation deliberately extended the current JSON/metadata structure instead of forcing an early database migration. Backend checks now guard list reads, updates, and deletion, so a regular account cannot manage another account's private organizational data. A small `Mixed` indicator on folder cards also makes inherited allow/block combinations easier to recognize before digging into child folders.

The separate interface pass kept this model readable: Perihelion Max Mode shows image-selection checkboxes only on hover or keyboard focus, then keeps them visible after selection. The public/private distinction is now clearer both in behavior and in the surrounding owner/admin/user vocabulary.

**Major outcomes:**
- Account-owned lists and tags with explicit private, all-account, and selected-account sharing
- Owner aggregate visibility preserved; regular accounts see only their own and explicitly shared organization data
- Backend authorization for list access, update, and deletion
- Folder access `Mixed` indicator and quieter Max Mode selection behavior
- Built and published frontend/backend source successfully

---

## Auth and Platform Identity

Auth continued to become the stable center of the platform's shared-account model. A production email and environment review confirmed the intended operating boundary: real SMTP credentials and internal log tokens live only in the untracked server `.env`, while tracked reference configuration stays sanitized. A direct diagnostic message was accepted by the mail host and later received, confirming that the notification path was working rather than merely configured.

The account and activity interfaces received several practical layout passes. Accounts now show logon state and recorded status time; information is arranged in balanced Account Details, Apps, and Owner Notes columns; app names wrap as whole links rather than becoming a continuous underlined block; and Options now follows the shared Perihelion-style title, subtitle, tabs, and restrained content rhythm. The end-of-month refinement flattened heavy panels, added lifecycle labels such as Registered, Approved, Blocked, and Deleted, and kept activity rows legible without hiding the shared background.

Central Auth was also narrowed to the places where it adds real access-control value. Dooky Detective, Jeffershizzle, Tourbillion, WMJefferson, Feed, and JeffersonWM Home were removed from central membership management; their independent owner/editor controls remain where appropriate. Equivalent repeated actions are increasingly logged as one consolidated notification with an Elements JSON link, rather than flooding activity with one event per element.

Public identity work began with `robots.txt`, `sitemap.xml`, `llms.txt`, and `about-for-ai.md` on JeffersonWM. Google Analytics started with a deliberately small public tier, then evolved into an explicit choice: Dooky Detective, Jeffershizzle, and WMJefferson now defer analytics until a visitor chooses `Yes` on a minimal `Analytic Cookies: (Yes) (No)` prompt. Declining leaves Google Analytics unloaded; necessary Auth sessions remain separate from optional analytics.

**Major outcomes:**
- Verified SMTP delivery and clarified production environment/secret handling
- Perihelion-style Auth pages, lifecycle labels, balanced account information, and readable memberships
- Consolidated activity events with Elements JSON payload links
- Public identity files and limited first-tier analytics rollout
- Explicit opt-in analytics controls for the independent public sites
- Central membership scope narrowed to actual shared-access applications

---

## JeffersonWM Home, Widget, and Singles

The JeffersonWM widget dashboard moved from a historical font-round tool toward a working curation interface. The old round controls were replaced with composable filters for Active, Hidden, Widget, Billionaire, Scallions, Latin, Symbols, and Modified. The toolbar was reorganized around the way the page is actually used: search, sample preset, sample text, grid/list display, and sorting. Supporting database fields for `latin_variant` and `is_symbol` allow type families to be identified accurately without treating every non-Latin primary family as unusable.

The widget system also expanded into a small publishing engine. The new Singles tab is backed by a `widget_singles` table and authenticated CRUD endpoints. It adapts the scholarship page into a reusable standalone shell with a generated slug, editable title/body, optional bottom links, and clean URL rewrites. A later pass upgraded its textarea to a Feed-style Write/Preview Markdown editor, added public Markdown typography, active/inactive page controls, accordion organization, automatic save on blur, and a reserved-URL registry that prevents collisions with applications or system routes. Inactive or unknown pages redirect silently to the shared 404 page without exposing a flash of draft content.

Seasons became more practical as an editable calendar directory. Its date editor now understands Mid-month, End of Month, and Specific Date choices with correct month length and leap-year boundaries. It gained fiscal-year markers, moon phases, zodiac items, and more useful relative display language for one-day events. Project Activity's service/status table was also given a stable minimum layout so narrow views scroll rather than collapse important labels.

**Major outcomes:**
- Practical typography filters and new font metadata for Latin variants and symbol families
- Singles page engine with clean slugs, Markdown editor/preview, availability controls, and reserved URLs
- Scholarship layout turned into a reusable public-page shell
- Month-aware Seasons editing and expanded seasonal/calendar content
- Project Activity table made reliable on narrow screens

---

## Scallions

Scallions launched as a purposely restrained application: a California-focused alphabetical directory of produce and sports seasons, with a click opening its date range and each item receiving a randomized curated typeface. The small scope was a strength; it put the widget font data to practical use without creating another dense dashboard.

By the end of the month, Scallions became the better home for Words of the Day. Daily terms from Dictionary.com, Merriam-Webster, The New York Times Learning Network, Wiktionary, Vocabulary.com, and Wordnik now interleave alphabetically with seasonal items, holidays, and moon phases. The term remains clean title text in the modal while the publisher name links directly to its source page. The JeffersonWM home widget was simplified in response: daily-word and typeface controls were removed so it can focus on greeting, location, time, date, and weather.

The backend replaced its rigid day-lock with a rolling 15-minute cache, while Scallions gained session storage and a network-first service worker to avoid visual flash and keep daily material responsive to source rollovers.

**Major outcomes:**
- New public seasonal directory with type-driven visual identity
- Daily vocabulary moved into a more appropriate, discoverable surface
- Six daily-word providers with direct source attribution
- Faster rolling cache, client session cache, and service-worker refresh behavior
- JeffersonWM home widget narrowed to core information

---

## Lionfish

Lionfish advanced from a hardware-interception prototype toward a more natural daily macro tool. Keypad buttons can now map to standalone modifiers - Ctrl, Shift, Alt, or Win - without requiring an alphanumeric companion. The interception engine preserves the expected physical behavior: pressing and holding a mapped keypad button holds the modifier in Windows, and releasing it lifts the modifier immediately. This makes ordinary actions such as Shift-typing, Ctrl-clicking, and Alt-dragging possible from the mapped hardware.

Key Map rows gained direct up/down reordering controls, with the result persisted to the active profile. Dark-mode work removed remaining bright borders and scrollbars across cards, dialogs, and lists. The updated standalone application was compiled, development-signed, and deployed to LocalAppData alongside its shortcut integration.

**Major outcomes:**
- Modifier-only mappings with true press/hold/release interception behavior
- Persistent interactive keymap reordering
- Complete dark-theme scrollbar and surface cleanup
- Updated single-file desktop deployment

---

## Pygmalion

Pygmalion entered the monorepo as a native Google TV alarm and ambient-media hub tailored to TCL Android TV hardware. The core wake architecture uses `AlarmManager.setAlarmClock()`, wake locks, and turn-screen-on window flags so an alarm can wake a display from low-power standby. The Android TV interface uses Jetpack Compose for TV with D-pad navigation, large readable clock design, wallpaper presentation, snooze/dismiss controls, and a thirty-second Media3/ExoPlayer volume ramp.

The companion Express server on port 8055 provides a local media library and API path for audio, 4K wallpapers, and video backdrops. The project was integrated with the monorepo's finish-stamp process, given a reserved URL slug, and successfully assembled as a 16.8 MB debug APK ready for emulator or TCL sideload testing.

**Major outcomes:**
- New native Google TV/Android alarm application
- Standby wake, audio fade-in, media playback, and boot rescheduling architecture
- Local media hub with audio, wallpaper, and video API paths
- Compiled debug APK and monorepo/tooling integration

---

## I Went to City

I Went to City established a useful pattern even though its first public concept was intentionally paused. The app was scaffolded as a focused Vite/React microsite with an Express backend, health endpoint, interest/email capture path, normal build/version aliases, server sync, and tunnel launch workflow. Its intended direction was an unofficial but encouraging City College of San Francisco enrollment companion: useful for people already considering enrollment and persuasive for people who had not considered it yet.

When the original assignment expired, the project was not discarded. It was published once to confirm the deployment route, moved behind a deliberate 404, archived as a server-side snapshot, and documented for later revival. That is a good example of a project being paused without losing its reusable structure or exposing an unfinished draft publicly.

---

## Feed, Tourbillion, and Cross-Site Maintenance

Feed gained persistent manual ordering for pinned entries, with signed-in up/down controls beside Share. Its footer credit and deployment workflow were cleaned up, and the client/server/share copies were reconciled after a publishing-path mismatch. Tourbillion received a smaller quality-of-life pass: Settings now closes when clicking outside it, and screensaver mode persistence through local storage was confirmed.

Across these maintenance sessions, the working pattern was intentionally small and specific rather than another platform-wide redesign. That included normalizing Auth link wrapping, correcting where footer credits point, publishing Perihelion selection improvements, and keeping independent sites outside central Auth when centralized membership would be more confusing than helpful.

---

## Platform Operations

October's most important invisible work happened after a system restart exposed several weaknesses in the service-launch workflow. Windows Terminal was interpreting semicolons in multi-statement commands as tab/pane delimiters, the workspace had been launching external Terminal windows instead of integrated terminals, persistent services were blocking sequential compound tasks, and an over-escaped stop-process regex prevented reliable cleanup of orphan processes.

The repair standardized the workspace around PowerShell process tasks in VS Code's integrated terminal, changed service-start compound tasks to parallel execution, kept restart operations sequenced only where stopping must finish first, corrected process matching, and expanded the launcher suite to include Scallions. The result was a 40-task workspace with 28 parallel startup targets, and the user confirmed that services returned to the integrated terminal flow.

**Major outcomes:**
- Reliable integrated-terminal service startup instead of external Windows Terminal windows
- Parallel launch behavior for persistent services and tunnels
- Corrected stop-server/stop-tunnel cleanup behavior
- Scallions added to the platform service launcher
- Feed publication and workspace-task JSON verified after recovery

---

## October Version Registry

| Application | October Position | Primary October Changes |
| :--- | :--- | :--- |
| **Perihelion** | Active | Account-specific lists/tags, selected sharing, owner-safe access checks, Max Mode polish |
| **Auth** | Active | SMTP verification, safer env practice, account/activity layout, membership cleanup, notification consolidation |
| **JeffersonWM Home** | Active | Typography filters, Singles engine, Markdown/availability controls, Seasons improvements, Project Activity layout |
| **Scallions** | New/active | Seasonal directory, dynamic type, daily-word integration, responsive caching |
| **Lionfish** | Active desktop utility | Modifier-only hardware mappings, hold/release behavior, keymap ordering, dark polish |
| **Pygmalion** | New native project | Google TV wake alarm/media hub scaffolded; debug APK built |
| **I Went to City** | Paused snapshot | Reusable Vite/Express/email-capture foundation built and intentionally parked |
| **Feed** | Active | Persistent pin ordering, editor movement controls, publishing-path recovery |
| **Tourbillion** | Active maintenance | Settings dismissal and screensaver persistence confirmation |
| **Stallioneer** | Maintenance phase | Stabilization checkpoint; control/options/export/dark-mode work carried into regular use |

---

## Closing Note

October made the JeffersonWM ecosystem more deliberate. The most important changes were not only new screens or new applications: they clarified who owns data, what is public, when analytics runs, where a project can pause safely, and how the services can be restarted without losing an evening to terminal behavior. The visible output was still significant - Scallions and Pygmalion arrived, Singles became a usable publishing tool, Lionfish became more capable hardware software - but the broader result is a platform that is easier to operate, explain, and extend.

The next direction is appropriately incremental: test Perihelion sharing with multiple real accounts, keep Auth and the reusable Peri-style page language coherent, test Pygmalion on actual TV hardware, and let actual daily use determine the next Stallioneer and Scallions improvements.
