# Supabase (separate projects per product — never shared)

- `aceminds/` — exam DB: migrations + edge functions + seed (AceMinds)
- `terapia/` — wellness DB: migrations + edge functions + seed (Terapia — sensitive data, strict RLS)

Create **2 Supabase projects** (free tier): `aceminds`, `terapia`. Service-role keys stay in Edge Functions/CI only.

---

## AceMinds setup (one-time, ~10 minutes)

### 1. Create the project
1. https://supabase.com → New project → name `aceminds` (region: closest to Nigeria, e.g. eu-west-1 or us-east-1)
2. Save the **database password** and **anon key** + **service role key** (Settings → API).

### 2. Apply schema + seed (Supabase CLI)
```bash
npm i -g supabase
supabase login
supabase link --project-ref <aceminds-project-ref>

# migrations (RLS-enabled schema)
supabase db push                        # applies supabase/aceminds/migrations/*

# reference data + sample questions (run in SQL editor or:)
psql "$ACEMINDS_DB_URL" -f supabase/aceminds/seed.sql
# (or paste seed.sql into the SQL Editor and run)
```

### 3. Deploy the edge functions
```bash
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<your service role key>
supabase functions deploy cbt --project-ref <aceminds-project-ref>
supabase functions deploy paystack --project-ref <aceminds-project-ref> --no-verify-jwt
```
> `SUPABASE_URL` and `SUPABASE_ANON_KEY` are injected automatically.

**⚠️ Single-file rule (BOOT_ERROR):** functions deployed through the Management API
upload only the body you send — **relative imports like `../_shared/cors.ts` never
resolve and the function fails at boot with `503 BOOT_ERROR`**. Keep helpers inline
in each `index.ts` (both `cbt` and `paystack` already inline the CORS/json/error
helpers). If you add a new function, copy the inline block — do not import from
`_shared/`. (`npm:` specifiers are fine — they resolve server-side.)

**Secrets for payments:**
```bash
supabase secrets set PAYSTACK_SECRET_KEY=sk_live_... SITE_URL=https://your-domain
```
- Without `PAYSTACK_SECRET_KEY`, `checkout` returns a clean `501 payments_not_configured`.
- Paystack webhook URL to paste in the dashboard:
  `https://xflxghjvzciwafxvbcwv.supabase.co/functions/v1/paystack` (no auth — HMAC signature verified instead).

### 4. Wire the web app
```bash
cd apps/aceminds-web
cp .env.example .env.local
# fill:
# NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
# NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
npm run dev
```
The app auto-detects the keys: **with them** it runs remote mode (server-timed mocks,
server scoring, answer keys never sent to the client). **Without them** it runs the
local demo mode (seeded in `src/lib/store.ts`, everything on-device).

### 5. Enable email auth
Authentication → Providers → Email: enable (disable "Confirm email" for quick testing).

---

## What the schema covers (docs/04-database-design.md §A)

| Migration | Contents |
|---|---|
| `0001_rbac_and_exam_content.sql` | roles, boards/types/subjects/topics, questions + options + versions + sources + reviews, mock templates, RLS |
| `0002_users_and_sessions.sql` | profiles, exam sessions (server `expires_at`), session snapshots, responses, results, breakdowns, audit logs |
| `0003_billing.sql` | plans, subscriptions, Paystack transactions, entitlement helper |

**Security invariants (do not weaken):**
- Students have **no direct read** on `question_options` (answer keys) — everything flows through the `cbt` Edge Function.
- `exam_sessions.expires_at` is written only by the service role.
- `payment_transactions.reference` is unique → webhook idempotency.
- Never put Terapia (wellness) tables in this project.

## Edge function actions (`cbt`)

| Action | Purpose |
|---|---|
| `mock-start` | create/resume timed mock; server deadline; stripped questions; daily mock allowance (402 `mock_limit`) |
| `mock-restore` | resume active session with saved answers |
| `answer` | progressive autosave; auto-closes expired sessions |
| `submit` | server-side scoring, idempotent, returns breakdown + wrong bank codes |
| `practice-start` | practice pool (answers stripped), filter by subject/topic code; clamps to daily allowance (402 `practice_limit`); returns `setId` + `remainingToday`. With `mistakes: true` (optional `sessionId`, `subjectCode`): the learner's open mistakes instead, oldest miss first; reply carries `mode: 'mistakes'` and `mistakesLeft` |
| `mistakes` | questions answered wrongly (practice or a marked mock) and not yet answered correctly in practice: `total`, `subjects[]`, newest 30 `items[]` without answers. Derived from `practice_logs` + `responses`; nothing extra is stored |
| `practice-check` | correctness + explanation for one practice answer; writes `practice_logs` (durable history) |
| `me` | current plan, entitlements, daily limits, subscription |
| `stats` | streaks, weekly activity, subject accuracy, recent results (each with its per-subject `breakdown`), `mistakes.open`; weak topics (each with `subjectCode`) gated to `analytics: advanced` |
| `topics` | topic list for a subject with published-question counts |
| `result-get` | full post-submission mock review (answers + explanations); `previous` = the mock before it, `retryable` = its wrong answers still open; 409 while in progress |
| `practice-review` | wrong answers from a practice set (optionally by `setId`) |
| `report` | student report on a broken question → Admin queue (partial unique open report/user) |
| `checkout` | initialise a Paystack transaction for a plan (needs `PAYSTACK_SECRET_KEY`) |

`paystack` (separate function, `verify_jwt: false`): webhook receiver — HMAC-SHA512
signature check, Paystack verify-API round-trip, amount match, idempotent
subscription activate/extend.

---

## Live deployment (eu-west-1, Free plan)

> **Out of date.** This table describes the first development set-up, not today's live site. For the live state see `docs/10-aceminds-operations-runbook.md` and `docs/12-aceminds-skills-and-gaps.md`.

| Item | Value |
|---|---|
| Project (AceMinds) | `xflxghjvzciwafxvbcwv` → `https://xflxghjvzciwafxvbcwv.supabase.co` |
| Project (Terapia) | `twijkfnerqpepglyejwe` — schema applied (0001–0003 + seed: 2 pathways / 12 steps) |
| Org | `gumrqjupulmejaijyach` (CyberElias-TechPros) |
| Frontend keys | `apps/aceminds-web/.env.local` (publishable key + URL) |
| Auth | email autoconfirm ON; site_url `http://localhost:5173` (dev); first signup auto-admin (`on_auth_user_created`, 0004) |
| Edge functions | `cbt` **v3 ACTIVE** (12 actions, inlined helpers), `paystack` **v2 ACTIVE** (verify_jwt false) |
| Seed | 16 published Qs, 8 subjects, 15 topics, 3 plans, 1 mock template |
| Imported bank | **20,278 Qs / 81,134 options** (jcp 2,000 · okosodo 998 · ALOC 1,439 · smartest 15,825 — mostly draft) |
| Syllabus topics | 25 JAMB subject hubs pulled → 173 syllabus topics (316 total) |
| Question total | **20,278** (16 published / rest draft awaiting Admin CMS review) |
| Admin | user `2d1b5f1f-…` is the sole admin (auto-bootstrap verified live) |

**Bulk-import trick (no local→cloud piping):** `pg_net` lets the database fetch source
files itself — useful for any GitHub-hosted source (okosodo next):

```sql
select net.http_get(url := 'https://raw.githubusercontent.com/<org>/<repo>/main/path.json');
-- responses land in net._http_response (id, status_code, content::text);
-- parse with jsonb_array_elements + insert (see session log / docs/07)
```

**Local import artifacts:** `supabase/aceminds/imports/` — `questions-jambcbt.sql`
(offline SQL path), `payload-*.json` (compact per-subject JSON for the pg_net path),
`loader-*.sql` (per-subject SQL loader).

**Admin bootstrap** — `on_auth_user_created` trigger (migration 0004) creates the
profile row at signup and grants **the first account admin** automatically while
zero admins exist, so `/admin` works as soon as you register. To grant any later
account explicitly:

```sql
insert into user_roles (user_id, role)
select id, 'admin'::user_role from auth.users where lower(email) = 'you@example.com'
on conflict do nothing;
```

---

## Production go-live checklist (AceMinds)

Code-complete and endpoint-tested; the only items left are keys/domain you supply:

1. **Paystack** — dashboard: create account → get secret key →
   `supabase secrets set PAYSTACK_SECRET_KEY=sk_...` → set webhook URL to
   `https://xflxghjvzciwafxvbcwv.supabase.co/functions/v1/paystack`.
   Without it, `checkout` answers `501 payments_not_configured` (clean CTA in the UI).
2. **`SITE_URL`** — `supabase secrets set SITE_URL=https://aceminds.name.ng`
   (Paystack callback lands on `/upgrade?ref=...`).
3. **Auth redirects** — Authentication → URL Configuration: add the production
   domain to Site URL + Redirect URLs (currently `localhost:5173`).
4. **Frontend deploy** — Vercel project settings are prepared but blocked:
   the account needs a **GitHub Login Connection** (Vercel → Settings →
   Connections → GitHub). Then deploy branch `arena/07f81709-terapia`,
   root `apps/aceminds-web` (see `docs/08-deployment-and-hosting.md`).
   Decide **Vercel Pro vs Cloudflare Pages** first — Hobby is non-commercial
   and this product takes payments.
5. **Content review** — `/admin` queue: promote draft questions to published
   (bank: ~22,229 drafts awaiting subject review).
6. **Mail** — autoconfirm is ON for dev; for production turn on confirmation
   emails (Auth → Providers → Email) so accounts are real.

