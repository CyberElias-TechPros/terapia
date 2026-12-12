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

### 3. Deploy the CBT engine
```bash
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<your service role key>
supabase functions deploy cbt --project-ref <aceminds-project-ref>
```
> `SUPABASE_URL` and `SUPABASE_ANON_KEY` are injected automatically.

### 4. Wire the web app
```bash
cd apps/aceminds-web
cp .env.example .env.local
# fill:
# VITE_SUPABASE_URL=https://<ref>.supabase.co
# VITE_SUPABASE_ANON_KEY=<anon key>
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
| `mock-start` | create/resume timed mock; server deadline; stripped questions |
| `mock-restore` | resume active session with saved answers |
| `answer` | progressive autosave; auto-closes expired sessions |
| `submit` | server-side scoring, idempotent, returns breakdown + wrong bank codes |
| `practice-start` | practice pool (answers stripped), filter by subject/topic code |
| `practice-check` | correctness + explanation for one practice answer |

---

## Live deployment (eu-west-1, Free plan)

| Item | Value |
|---|---|
| Project (AceMinds) | `xflxghjvzciwafxvbcwv` → `https://xflxghjvzciwafxvbcwv.supabase.co` |
| Project (Terapia) | `twijkfnerqpepglyejwe` — created, schema **pending** |
| Org | `gumrqjupulmejaijyach` (CyberElias-TechPros) |
| Frontend keys | `apps/aceminds-web/.env.local` (publishable key + URL) |
| Auth | email autoconfirm ON; site_url `http://localhost:5173` (dev) |
| Edge function | `cbt` deployed, `verify_jwt: true`, v1 ACTIVE |
| Seed | 16 published Qs, 8 subjects, 15 topics, 3 plans, 1 mock template |
| Imported bank | 2,000 jambcbt-premium Qs as **draft** + 8,064 options + provenance |
| Question total | **2,016** (16 published / 2,000 draft awaiting Admin CMS review) |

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
