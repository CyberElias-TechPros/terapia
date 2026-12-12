# Deployment & hosting (AceMinds web)

Status: **code-ready, deployment blocked on Vercel ↔ GitHub login connection.**

## Current state

- App: `apps/aceminds-web` — **Vite + React SPA** (react-router, MUI), build ≈ 1.3 MB `dist/`.
- Backend: **Supabase directly from the browser** (REST + `cbt`/`paystack` edge functions).
  Vercel never proxies API traffic — it only serves static files + the HTML shell.
- Auth sessions live in **localStorage** (supabase-js default). No session cookies.
- `main` only contains the README; all app code is on `arena/07f81709-terapia` — deploy from
  that branch until it merges.
- Build-time env (already prepared): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
  (publishable key).

## Blocker

`create_project` fails with: *"You need to add a Login Connection to your GitHub account first."*
Fix (user, once): Vercel dashboard → **Settings → Integrations / Connections → GitHub →
Connect** (authorize the `CyberElias-TechPros` account), then ask to retry — project settings
are ready to go:

| Setting | Value |
|---|---|
| Framework | `vite` |
| Root directory | `apps/aceminds-web` |
| Build command | `npm run build` |
| Install command | `npm install` |
| Output directory | `dist` |
| Git | `CyberElias-TechPros/terapia`, branch `arena/07f81709-terapia` |
| Env | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` |

**Plan decision:** Vercel **Hobby is non-commercial** and AceMinds is commercial (Paystack).
Before launch pick **Vercel Pro** or a commercial-friendly host (e.g. Cloudflare Pages, free).

## Cloudflare in front — verdict for THIS app

Evaluated against generic "proxy Vercel behind Cloudflare" advice (written for Next.js):

- **Not worth it at current scale.** Vercel serves a 1.3 MB static bundle; all question,
  auth and payment traffic bypasses Vercel entirely (browser → Supabase). Caching at
  Cloudflare saves negligible Fast Data Transfer while: adding a proxy hop, **disabling
  Vercel Bot Protection**, and requiring cache purges on every deploy.
- Half the standard rule set does not apply: no `/_next/static/`, no RSC/ISR, no Vercel
  image optimization. The "session cookie bypass" caveat does not apply (no cookies;
  page data is fetched by XHR).

### Adopt later, when a custom domain + real traffic exist

1. DNS: add domain in Vercel → create its records in Cloudflare as **DNS only (grey)** →
   after Vercel issues the cert, switch to **Proxied (orange)**. SSL/TLS = **Full (strict)**
   (Flexible causes redirect loops).
2. Cache Rules (later rules win), simplified for this SPA:
   - `/_next/` → n/a; use Vite assets: `starts_with(http.request.uri.path, "/assets/")`
     → Eligible, Edge + Browser TTL 1 year (files are content-hashed).
   - `http.request.uri.path eq "/" or ends_with(path, ".html")` → Eligible, Edge TTL ~5 min
     (HTML shell must refresh after deploys).
   - `starts_with(path, "/api/")` → n/a (no API on this origin); keep bypass for any
     future server routes.
3. Turn on **Tiered Cache** only after traffic justifies it.
4. **Purge on every production deploy.** GitHub cannot see Vercel deploys until the
   connection exists; once it does, either use Vercel's post-deploy hook or this workflow
   with `CF_ZONE_ID` + `CF_API_TOKEN` secrets:

   ```yaml
   name: Purge Cloudflare
   on: deployment_status
   jobs:
     purge:
       if: github.event.deployment_status.state == 'success' && github.event.deployment_status.environment == 'Production'
       runs-on: ubuntu-latest
       steps:
         - run: |
             curl -fsS -X POST "https://api.cloudflare.com/client/v4/zones/${{ secrets.CF_ZONE_ID }}/purge_cache" \
               -H "Authorization: Bearer ${{ secrets.CF_API_TOKEN }}" \
               -H "Content-Type: application/json" \
               --data '{"purge_everything":true}'
   ```

5. Offload heavy files to **R2** only when we serve large downloads to users (e.g. PDF
   exports of the question bank) — nothing in the current bundle needs it.
6. Verify: second load shows `cf-cache-status: HIT` on `/assets/*`.

### Skip for now

Tiered Cache (premature), cookie-bypass rules (no cookies), swapping Vercel Analytics,
`prefetch={false}` (react-router does not prefetch by default), Workers migration
(revisit only if we choose the Cloudflare Pages route instead of Vercel Pro).
