# Tylion

> **ARCHIVED — 2026-11-27.** Development and normal startup are disabled. Read [archive and restore instructions](docs/ARCHIVED.md) before resuming.


> Current direction (2026-11-27): all B2 collections are private. Dooky and scans require owner access; anonymous users see no collections. Public assets stay on the existing server APIs/tunnels. Earlier public-B2 milestones below are historical. Google Drive support is under consideration.

A standalone product for whole files within JeffersonWM's `apps/tylion`: images, documents, audio, video, archives, and everything else worth keeping. Backblaze B2 holds the bytes; Tylion provides browsing and eventually permissions, organization, and recovery. It shares the JeffersonWM Git repository, not another app's UI or data model.

**Status: v0.2.4, archived.** The deployed health endpoint confirms this version. Both B2 collections are private; owner browsing, Auth sign-out, automatic access checks, image previews, and temporary download links are implemented. Uploads, file mutations, search/catalog, vault encryption, and Google Drive integration remain future work.

## Start locally

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Open http://127.0.0.1:5180. The API listens on http://127.0.0.1:8170. Storage defaults to off, so a fresh checkout needs no account or secret. See [setup](docs/SETUP.md) to enable the already-uploaded public collection.

## Project layout

```text
frontend/       React + TypeScript + Vite interface
backend/        Node + Express API, B2 adapter, access-policy tests
scripts/        Build, package, dev, versioning adapters, server helpers
docs/           Architecture, setup, deployment, product decisions
ROADMAP.md      GitHub-ready milestone issue
CHANGELOG.md    Human-readable release notes
```

GitHub CI and the Tylion issue template live in the repository-root `.github/` directory. Run `npm run dev:tylion` from the repository root, or `npm run dev` from this app folder.

## Commands

| Command | Outcome |
| --- | --- |
| `npm run dev` | Start local frontend and API |
| `npm run server` | Start API from source |
| `npm start` | Start compiled API |
| `npm run check` | Type checks, access-policy tests, production build |
| `npm run build` | Build frontend and backend; does not deploy |
| `npm run package` | Prepare a secret-free release directory; does not deploy |
| `npm run buildlog -- --note "Description"` | Build and record a local/shared version-log entry; no FTP upload |
| `npm run version:patch` | Bump root package version, build and log through JeffersonWM |
| `npm run version:minor` / `version:major` | Same workflow for larger releases |
| `npm run jeffvers` | Show Tylion entries in the shared version log |

This app's package.json is its version source. Build output includes version metadata. App builds are self-contained; version/buildlog adapters locate the enclosing JeffersonWM repository or `JEFFWM_ROOT`.

## Boundaries

- Only explicit configured collections can be listed. The starter never reads arbitrary buckets or local file paths from browser input.
- Private requests validate the central session on every request. The personal scans collection is owner-only unless a specific Auth user ID is granted access; app membership or admin status alone is insufficient.
- Permanent B2 credentials are backend-only. Signed URLs will be short-lived bearer access, not permanent secrets.
- Browsing performs no B2 writes, deletes, or privacy changes.
- Public means publicly downloadable. Tylion cannot make an already public B2 object private by hiding it in its interface.
- The project is proprietary/private by default. Select a license before public distribution.

## Planning

- [GitHub roadmap](ROADMAP.md)
- [Architecture and visual map source](docs/ARCHITECTURE.md)
- [Setup checklist](docs/SETUP.md)
- [Deployment plan](docs/DEPLOYMENT.md)
- [Decisions](docs/DECISIONS.md)
- [Existing scripts/versioning integration](docs/INTEGRATIONS.md)
- [Auth and private access](docs/AUTH.md)
