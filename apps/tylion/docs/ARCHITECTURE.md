# Tylion architecture


> Current direction (2026-11-27): all B2 collections are private. Dooky and scans require owner access; anonymous users see no collections. Public assets stay on the existing server APIs/tunnels. Earlier public-B2 milestones below are historical. Google Drive support is under consideration.

## Product boundary

Tylion owns file management as a standalone product. Perihelion, Aphelion, and future apps may become API consumers, but are not its parent application. Files stay in B2. A metadata catalog, when introduced, tracks names, tags, collections, access grants, and object versions without duplicating file bytes.

## Visual map

Editable board: https://www.tldraw.com/f/F8Z4bLcNXhl7cyAvueExf

Paste this Mermaid source into GitHub for a portable diagram:

```mermaid
flowchart TD
    USER[Windows or browser user] --> UI[Tylion frontend]
    UI --> API[Tylion backend API]
    API --> AUTH[Central session and collection permissions]
    API --> PUBLIC[B2: public dooky-detective]
    API --> PRIVATE[B2: private scans-art]
    API --> CATALOG[Metadata catalog: planned]
    AUTH --> LINKS[Two-minute signed private links]
    LINKS --> PRIVATE
    USER -->|Direct authorized download| PRIVATE
    USER -->|Public download| PUBLIC
    CF[Optional Cloudflare delivery] --> PUBLIC
    UI --> FILES[Folders / search / previews / details / transfers]
```

The initial backend lists up to 100 objects/prefixes per page through B2's S3-compatible API. No Amazon account, Amazon storage, or paid AWS service is involved. AWS SDK is a software library configured to call B2.

## Current collections

| Collection | B2 bucket | Prefix | Visibility |
| --- | --- | --- | --- |
| Dooky Detective | dooky-detective | photos/01 through photos/06 | Public |
| Scans & artwork | scans-art | existing scan folder | Private; owner-only unless explicitly granted |

The `keep` source is not a current Tylion collection. Its old private cloud copy was removed at the user's request. Source files on the home server remain intact.

## Access flow after milestone 2

1. User signs in with a server-validated session.
2. API authorizes the collection and requested object. It never accepts arbitrary bucket names.
3. API issues a short-lived signed URL for that exact object.
4. Browser transfers bytes directly to/from B2 rather than streaming through shared hosting.

Private responses and signed URLs must never be cached publicly. A shared signed URL remains usable until expiry; deletion of downloaded copies is impossible. Authorization at a Cloudflare Worker is an optional later design, not provided merely by placing a private origin behind a Worker.

## Preview policy

Images are lazy loaded; future grid thumbnails should be generated and cached, not download full scans to render a grid. Supported PDF, audio, and video previews are incremental milestones. Unsupported codecs receive a download fallback; no automatic transcoding is promised. HTML, SVG, and executables are never inserted into the app's DOM. Unknown objects download with safe response headers.

## Hosting

- Local: frontend 127.0.0.1:5180, backend 127.0.0.1:8170.
- Selected deployment (2026-11-22): follow Stallioneer. The packaged Node service now serves the built frontend and `/api/*` together. Tunnel `tylion` at `tylion.jeffersonwm.com` will forward to server port 8170 once deployed. Local development remains on ports 5180/8170.
- Same-origin application/API simplifies routing and session handling. Auth/Multimillion remains a separate identity service. A separate API hostname is optional for future clients, not a prerequisite for a Windows component.
- Home-server failure: B2 originals survive, but a home-hosted API and login may be unavailable. Recovery credentials must exist independently. A remote API host is required for true app independence from that server.
- Cloudflare caching is optional for appropriate public website assets, not an unlimited free streaming plan.

## Data and recovery

B2 is storage, not automatically a second backup. Preserve the originals and separately back up the future metadata database, identity configuration, and encryption recovery material. Reconcile imports and verify a restore before enabling destructive actions. Client-side vault encryption is separate from private app storage and remains planned.
