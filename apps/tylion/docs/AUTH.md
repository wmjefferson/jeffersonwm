# Central Auth and private access

Implemented 2026-11-22; live shared-cookie sign-in awaits the production hostname.

## Identity flow

- The sign-in button goes to `/api/auth/login`, which redirects to the configured Auth service's `/home` with a fixed, server-configured return URL. Browser-supplied redirect destinations are ignored.
- Auth manages passwords, sessions, logout, approval, blocking, and account recovery. Tylion stores no passwords and creates no competing login system.
- On each private request, Tylion forwards **only** `auth_jeffersonwm_session` to Auth `/api/auth/status`. It accepts a user only when the response is valid, approved, not blocked, and not deleted.
- Owner/admin status or `tylion` membership grants application eligibility. It does **not** grant access to every collection.
- Private scans are owner-only by default. Additional immutable user IDs can be explicitly granted through `TYLION_SCANS_USER_IDS`; these users must also have Tylion eligibility.
- No browser identity payload, header claiming to be an owner, or development bypass can unlock private collections.

## File flow

Private listings are authorized before B2 is contacted. They contain no signed URLs. Opening/downloading a file rechecks identity and collection/object scope, then generates a GET-only B2 URL valid for 120 seconds. A shared URL is usable by its holder until expiry. Logout or account revocation prevents new URLs but cannot revoke an already issued URL early or erase downloaded bytes.

The API and private-object responses use no-store caching; the frontend sends no referrer. Unsupported/active content is served as an attachment with an octet-stream content type. Only allowlisted image extensions can use inline preview responses. Public Dooky files remain public at B2 regardless of app sign-in.

## Local development

Public browsing works at 127.0.0.1:5180. The real central cookie belongs to `.jeffersonwm.com` and cannot be forwarded by a loopback browser. Signing in at Auth and returning to loopback will not authenticate Tylion. This is a domain boundary, not a reason to weaken the cookie or add an owner bypass.

Automated tests use a local mock identity service with the real verifier, plus authorized/unauthorized route tests. Real sign-in must be exercised after deploying to `tylion.jeffersonwm.com`. The frontend rechecks access on focus and offers Refresh access after account changes. Account management and sign-out happen in Auth.

## Credentials

Dedicated bucket-restricted read-only keys were configured through `scripts/configure-readonly-b2.ps1`, which verifies B2 capabilities and bucket scope. On this PC they are stored under `%LOCALAPPDATA%\Tylion\credentials\b2-readonly.json`, with filesystem access restricted to the current user. `.env` contains only its path. Production must provision an equivalent protected file on the server or backend environment variables; do not publish or bundle credentials.

## Validation completed

- 13 automated tests: anonymous access, ungranted app members/admins, explicit grants, revoked/blocked sessions, Auth outages, cross-site requests, safe return URLs, object scope, response caching, signed-link expiry settings, and production frontend/API routing.
- Live read-only B2 listings for both collections and a real private signed download passed.
- A real B2 URL was accepted before its 120-second expiry and denied with HTTP 401 after expiry.
- Anonymous access to the real Auth status endpoint is reachable and returns no user.
- Production-package frontend and API both respond from one local origin.

Pending: live hostname/TLS/tunnel setup, deployment of Auth registry changes, real owner sign-in, and a logout/expiry check in that production browser environment.
