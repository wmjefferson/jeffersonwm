# Changelog

## 0.2.4 — 2026-11-27

- Made both B2 collections private, with owner authorization and expiring links for Dooky as well as scans.
- Replaced the anonymous public-library view with a sign-in screen that reveals no collection names.
- Verified both B2 buckets are allPrivate; existing public server files and tunnels remain unchanged.

## 0.2.3 — 2026-11-26

- Omit private collection names and descriptions from discovery unless the session has permission.
- Replace Account with Sign out, revoke the central Auth session, and clear private views immediately.
- Establish identity and collections together on load; recheck on tab return and periodically without a manual refresh button.
- Discard stale access and preview responses after session changes.

## 0.2.2 — 2026-11-22

- Moved Tylion to port 8170 because Scallions occupies 8160; updated development, deployment, and setup checks.
- Server setup reuses a healthy Tylion process and reports other listeners without stopping them.

## 0.2.1 — 2026-11-22

- Assigned Tylion port 8160 to avoid Billionaire on 8140 and Stallioneer on 8150; updated local proxy and deployment instructions.

## 0.2.0 — 2026-11-22

- Connected central Auth session verification with fail-closed private access and owner-only scans unless explicitly granted.
- Added on-demand two-minute private download/preview links, safe attachment handling, and account controls.
- Added production single-host frontend/API serving and verified read-only B2 credentials outside the repository.
- Added identity/access/routing tests and deployment guidance; live hostname sign-in verification remains pending.

## 0.1.0 — 2026-11-21

- Established Tylion as a standalone general-file product in JeffersonWM apps/tylion with frontend, backend, tooling, and GitHub workflow.
- Added a read-only public B2 browser foundation with pagination and image previews; private collections fail closed pending sign-in.
- Added architecture, setup, deployment, and milestone roadmap documentation.
