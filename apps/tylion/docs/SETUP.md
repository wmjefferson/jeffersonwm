# Setup checklist


> Current direction (2026-11-27): all B2 collections are private. Dooky and scans require owner access; anonymous users see no collections. Public assets stay on the existing server APIs/tunnels. Earlier public-B2 milestones below are historical. Google Drive support is under consideration.

## Already prepared

- App folder in the existing JeffersonWM repository: `apps/tylion`. No separate GitHub repository is needed.
- Frontend/backend folders, package lock, checks, CI, packaging, version/buildlog integration.
- Public collection browsing and private owner-only access checks, with access denied when identity is missing, invalid, or unavailable.
- Existing B2 test data remains in place; setup does not alter objects or bucket privacy.

## Local development

Requirements: Node 22.12+ (Node 24 LTS recommended), npm, Git. This PC already has Node 24 and npm.

```powershell
Set-Location 'C:\Users\wmjef\Desktop\Precious Box\Dotcoms\jeffersonwm\apps\tylion'
npm ci
Copy-Item .env.example .env  # only when .env does not already exist
npm run dev
```

Open http://127.0.0.1:5180. A clean checkout has storage off.

To test the public collection with the existing local key, edit `.env`:

```env
TYLION_STORAGE=b2
TYLION_RCLONE_CONFIG=C:/Users/wmjef/AppData/Local/B2Test/credentials/rclone.conf
```

The API reads the protected config in memory. It uses the `dooky` entry; it does not copy keys into source. Do not use this local adapter in production. Prefer a fresh **read-only**, bucket-restricted B2 application key for ongoing Tylion development; your earlier transfer keys have broader read/write permissions.

## What the owner needs to choose

1. Use the existing JeffersonWM GitHub repository. Paste ROADMAP.md into a Tylion tracking issue and review/commit the app plus shared-tool integration there. Do not upload local secrets or media. No push is performed by setup.
2. Approved direction: `tylion.jeffersonwm.com` for the app and `/api/*`, through tunnel `tylion` to `http://127.0.0.1:8170`. Production frontend serving is implemented and locally tested; DNS/tunnel have not been provisioned.
3. Approved identity: Auth/Multimillion. Session and collection checks are implemented. Deploy the prepared Auth app-registry changes so `tylion` appears in membership management. Verify the actual owner sign-in on the Tylion hostname before general use. Personal scans stay owner-only unless explicitly granted by immutable user ID.
4. Dedicated read-only keys for both collections were validated and configured on this PC on 2026-11-22. The backend reads an external protected file; the original read/write transfer keys remain separate. Server-side credentials must be provisioned separately for deployment. To repeat setup, run `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/configure-readonly-b2.ps1` from the app folder.
5. For deployment, create a Cloudflare tunnel route to `http://127.0.0.1:8170` on the server. Store its token at the server user's `.cloudflared/tokens/api-tylion.token`; never in Git or chat.
6. Decide whether the long-term API should live off the home server to survive a home-server outage. Initial tests do not require another paid service.

No new Amazon account, AWS subscription, database purchase, or 2 TB commitment is needed for foundation testing.

The production Auth cookie is scoped to `.jeffersonwm.com`, so returning from Auth to `127.0.0.1` does not sign the local app in. Local tests use a mock identity service to prove allowed/denied behavior; no development identity bypass is shipped. See [Auth details](AUTH.md).
