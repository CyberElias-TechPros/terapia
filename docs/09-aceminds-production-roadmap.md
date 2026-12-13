# AceMinds — Production Readiness Roadmap (micro-step)

Status: **active plan** · Created: 2026-12-12 · Scope: `aceminds-web` only (Terapia, mobile apps,
school portal explicitly out of scope until AceMinds ships).

This is the single checklist from *current state* to *public production launch*. Phases are in
critical-path order; steps inside a phase can parallelise. `[x]` = done, `[~]` = built, waiting for an owner action (see the status table below).

---

## Status after the implementation pass (2026-12-12)

Legend: `[x]` done · `[~]` built and tested in the repo, waiting for an owner action
(run a script, deploy, add a secret) · `[ ]` not started. The step-by-step owner checklist
is `docs/10-aceminds-operations-runbook.md` §1.

| Phase | Now in the repo | Still needs the owner |
|---|---|---|
| A/B Deploy | Vercel project `terapia` builds from `main`; domain `aceminds.name.ng` verified; Supabase env vars set on Vercel | A deployment made **after** the env vars were added (merge this work to `main`). Support mailbox (A4). Paystack keys (A5) |
| C Supabase | `ops/security-audit.sql` (C7); `.github/workflows/db-backup.yml` (C8); 0005 index fix | Run migration 0006; set Auth URLs (C1); SMTP (C2/C3); secrets (C4/C5); add backup secrets |
| D Content | Source ledger (D1); `/sources` page (D2); `ops/qa-checks.sql`, `qa-fixes.sql`, `publish-all.sql` (D3–D5); UTME 180-question mock template + sectioned mock engine (D7) | Run the scripts (`publish-all.sql` publishes every source — owner decision 2026-12-12); answer takedown requests within 2 working days |
| E Product | Four exams in the catalogue with per-exam subject rules; onboarding, dashboard, practice, mock, settings follow the chosen exam; payment amount/currency verification; return-from-Paystack confirmation | Deploy `cbt` + `paystack`; payment rehearsal (runbook §2); switch exams on with `ops/exam-availability.sql` once content passes the bar |
| F QA | Phone + desktop screenshots of 11 routes in demo mode: no console errors, no horizontal overflow | Full matrix on the live site after deploy (F1–F6) |
| G Observability | PostHog events and Sentry error capture (both off until a key is set); route and global error screens; `aceminds-ci` workflow | Create PostHog/Sentry projects, add keys to Vercel; uptime monitor (G3) |
| H Legal | Terms (8 sections) and Privacy (10 sections) rewritten: NDPA, minors, exam-body disclaimer, refunds, processors; refund/data/takedown runbook | **Lawyer review** of both texts; live mailbox |
| I Performance/SEO | Hero image via `next/image` with priority; site-wide Organization + WebSite JSON-LD; `/admin` is already its own route chunk; footer links Topics/Sources/Terms/Privacy on every public page | Search Console (I4); Lighthouse on the live site (I6) |

**Launch bar used by `ops/exam-availability.sql` (D6, refined):** an exam may be switched on
when at least 5 of its subjects each have ≥50 published questions **and** its compulsory
subjects are ready — UTME: Use of English ≥60 (one full mock paper); WAEC/NECO: English and
Mathematics ≥50 each; Post-UTME: the screening paper ≥50. The overall gate of ≥1,000
published questions still applies.

**Whole bank in use (owner decision, 2026-12-13):** `ops/go-live.sql` replaces the separate
steps named in this document (`0006`, `qa-fixes.sql`, `publish-all.sql`,
`exam-availability.sql`). It adds a fifth exam (University courses), self-marked theory
practice, a mock paper for every exam, and switches every exam on; the launch bar above is
now a readiness report, not a gate. Run order: deploy `cbt` + `paystack`, run `go-live.sql`,
run `qa-checks.sql` (runbook §1).

**Publish scope (owner decision, 2026-12-12):** the whole bank is published, from every
source, by `ops/publish-all.sql` — this replaces the licence holds described in D1 and D5
below. Only questions the app cannot use are left out. The source ledger and the risk this
carries are in `docs/07`. WAEC, NECO and Post-UTME can be switched on with
`ops/exam-availability.sql` once the script has run.

---

## 0. Current state (verified at the start of the pass)

| Area | State |
|---|---|
| Frontend | ✅ Next.js 14.2 App Router, `next build` green (20 routes), dev on `:5173`, commit `fc0d4fa`/`05193f7` pushed |
| SEO | ✅ Per-route metadata/OG/canonical, `sitemap.xml`, `robots.ts`, `/topics/*` SSG, `noindex` on logged-in routes, OG cover generated. ❌ not yet verified on a live domain, no Search Console |
| Backend | ✅ Supabase `xflxghjvzciwafxvbcwv`; migrations 0001–0005 + seed; `cbt` v3 ACTIVE (12 actions); `paystack` v2 ACTIVE (webhook signature checked, one-time charge → internal subscription) |
| Question bank | ✅ 22,245 rows · 33 subjects + postutme · 356 topics · `difficulty` column exists · **only 16 published, 22,229 drafts** |
| Free tier | ✅ `practice_daily_limit` = 20/day (plan-driven), mocks limited, Lagos (UTC+1, no DST) day boundary handled in `cbt` |
| Auth | ⚠️ `mailer_autoconfirm` ON (no email confirm); redirect allowlist still `localhost:5173`; password-reset emails use Supabase default SMTP (undeliverable at scale) |
| Billing | ❌ checkout returns 501 until `PAYSTACK_SECRET_KEY` set; no live keys yet; webhook URL not registered at Paystack |
| Exam coverage | ⚠️ onboarding offers **UTME only** (`EXAM_TYPES`: ssce/neco `available:false`, postutme missing) although bank contains WAEC/NECO/Post-UTME content |
| Mocks | ⚠️ 1 demo `mock_templates` row; `mock_sections` exists |
| Admin | ✅ in-app `/admin` (537 lines, `is_admin()` gated, noindex): question review/stats/reports. `apps/aceminds-admin/` = placeholder |
| Deploy | ❌ no Vercel project (blocked ×4 on user's GitHub Login Connection); domain `aceminds.name.ng` **paid, pending activation** |
| Crons | ✅ clean — `cron.job` empty (waec-pull & pdf-stage self-unscheduled) |
| Quality | ❌ no test suite, no CI build, no error tracking, no analytics, no uptime monitor |
| Legal | ⚠️ terms/privacy exist (NDPA-aware, `support@aceminds.name.ng`) but mailbox not live; no exam-board disclaimers; no content-attribution page |

**Definition of Done (launch):** a stranger can discover AceMinds on Google → sign up → practise →
take a paid mock/subscription → pay successfully in ₦ → an operator can see errors and fix them →
content licences are respected → nothing above shows ❌.

---

## Phase A — Unblock decisions & accounts  *(owner: USER, do in parallel with B–D)*

- [x] **A1. Vercel ↔ GitHub connection** (the only thing blocking project creation):
  Vercel dashboard → **Settings → Connections → GitHub → Connect** → authorize
  `CyberElias-TechPros`. Then ask the agent to retry `create_project`.
- [ ] **A2. Plan decision — Vercel Hobby vs Pro** (docs/08): AceMinds is commercial (Paystack),
  Hobby is non-commercial. **Recommendation: Vercel Pro ($20/mo) from public launch**; Hobby is
  only acceptable during a truly private, unmonetised beta.
- [x] **A3. Activate domain `aceminds.name.ng`** (paid, pending activation → registrar panel
  "activate"). Decide final DNS host: either Vercel nameservers or A/NS records at current DNS.
- [ ] **A4. Support mailbox** `support@aceminds.name.ng` → forward to
  `cyberelias.tk@gmail.com` (or Workspace/Zoho). Terms/privacy already publish this address.
- [ ] **A5. Paystack live keys**: dashboard.paystack.com → Settings → API Keys & Webhooks →
  copy **Public** + **Secret** (live). Keep test keys too (Phase E uses them first). Note the
  webhook URL to register in E6.
- [ ] **A6. (optional) Merge strategy**: Vercel can deploy straight from
  `arena/07f81709-terapia`; merging to `main` (README-only today) can wait until first stable
  production deploy — but do it before any long-lived work to avoid divergence.

## Phase B — Deploy pipeline (Vercel)  *(agent, unblocked by A1)*

- [x] **B1. Create project** with the ready settings table (docs/08):
  framework `nextjs` · root `apps/aceminds-web` · build `npm run build` · install `npm install` ·
  output default · branch `arena/07f81709-terapia`.
- [x] **B2. Env vars** (Project → Settings → Environment Variables, Production+Preview+Development):
  - `NEXT_PUBLIC_SUPABASE_URL` = `https://xflxghjvzciwafxvbcwv.supabase.co`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `sb_publishable_wcCFay54fyAF1v9cm015qg_gFjqFV3k`
  (Both marked sensitive/encrypted. Nothing else is needed on Vercel — Paystack secrets live in
  Supabase, not the frontend.)
- [ ] **B3. First deploy** → watch build log: must show ~389 `● /topics/[code]` entries
  (356 topics + 33 subjects) generated — this only happens on Vercel, whose build network can
  reach Supabase (sandbox could not).
- [x] **B4. Domain**: Project → Domains → add `aceminds.name.ng` → create the DNS records it
  shows (A/CNAME or NS) → wait for TLS "Valid Certificate".
- [ ] **B5. Prod smoke (curl)** — all must pass on `https://aceminds.name.ng`:
  - `curl -sI /` → 200; `<title>` absolute; `og:image` → `/images/og-cover.jpg` → 200
  - `/login /register /reset /terms /privacy /topics` → 200 with own `<title>`
  - `/sitemap.xml` → contains `/topics/<codes>` (hundreds of `<loc>`)
  - `/robots.txt` → disallows `/results/ /admin /settings /onboarding /upgrade`
  - `/dashboard` → `<meta name="robots" content="noindex, nofollow">`
  - `/definitely-not-a-page` → 404 page (not framework default)
  - fonts: `<link rel="preload" … woff2>` present, no `fonts.googleapis.com` references
- [ ] **B6. Redirect hygiene**: Vercel → Domains → set primary domain (apex vs www, pick one,
  other301s); enforce HTTPS.
- [ ] **B7. Branch protection note**: disable "Vercel authentication on previews" if you want
  shareable preview URLs (optional).

## Phase C — Supabase production hardening  *(agent + user)*

- [~] **C1. Auth URL configuration**: Supabase → Authentication → URL Configuration →
  Site URL = `https://aceminds.name.ng` · add redirect URLs
  `https://aceminds.name.ng/*` (needed for password-reset `redirectTo: window.location.origin`).
- [ ] **C2. Auth email decision** (pick one):
  - **(recommended for v1)** keep `mailer_autoconfirm` → zero-friction signup; accept that reset
    emails are best-effort; add rate-limit/captcha later if spam appears; OR
  - enable confirmations + **C3 custom SMTP** (Resend/SMTP2GO/mailgun → Supabase → Auth → SMTP
    settings) → test a reset email end-to-end (inbox, spam folder, link works).
- [ ] **C3. (if C2b) Custom SMTP** + send a test password-reset from prod URL; verify SPF/DKIM.
- [ ] **C4. Paystack secret**: `supabase secrets set PAYSTACK_SECRET_KEY=sk_live_…`
  (CLI) or Dashboard → Edge Functions → Secrets. Then smoke the function:
  `curl -s https://xflxghjvzciwafxvbcwv.supabase.co/functions/v1/paystack` → expect a
  controlled error (not BOOT_ERROR) — confirms v2 still loads the secret.
- [ ] **C5. Register webhook at Paystack** (A5): Dashboard → Settings → Webhooks →
  `https://xflxghjvzciwafxvbcwv.supabase.co/functions/v1/paystack` → events
  `charge.success`, `charge.failed` (verify the exact event names against
  `supabase/aceminds/functions/paystack/index.ts`).
- [ ] **C6. Verify function states**: Functions list → `cbt` (v3) + `paystack` (v2) both
  **Active**, `paystack` has **verify JWT = OFF**, `cbt` ON. Re-run the smoke rids pattern from
  session history (practice limits, results, plans).
- [~] **C7. RLS audit** (one query, expect only `SELECT … qual true` for anon on
  subjects/topics/question-options-needed tables and admin-only writes):
  ```sql
  select tablename, policyname, cmd, qual from pg_policies
  where schemaname='public' order by tablename, cmd;
  ```
  Manually confirm: no anon `INSERT/UPDATE/DELETE` anywhere except the documented
  `profiles` bootstrap + auth-owned flows.
- [~] **C8. Backup**: new workflow `.github/workflows/db-backup.yml` — weekly `pg_dump`
  (`$SUPABASE_DB_URL` secret) → gzip → commit to a **private** backup repo or Cloudflare R2.
  (Supabase Free = PITR limited; a weekly dump is the floor, daily once revenue exists.)
- [ ] **C9. Hygiene**: confirm `cron.job` is empty (✅ verified — re-check after any import
  work); delete old `net._http_response` rows if table is large
  (`delete from net._http_response where id < 1000;` — pg_net history only).
- [ ] **C10. Admin on prod**: log in as `2d1b5f1f-6cd6-43a0-a7f9-a336f0ccd19c` → `/admin`
  renders review tab; a non-admin account gets "unauthorized".

## Phase D — Content readiness (longest lead — start NOW, parallel)  *(agent builds, user reviews)*

Bank: **22,229 drafts → publishable, licence-clean set.** Launch gate below.

- [x] **D1. Licence ledger** (doc table in `docs/07-dataset-sources.md`): per source →
  licence, attribution required, resale allowed, publishable?
  - smartest (15,825): attribution + **no resale** → publishable with credit page, no bulk export
  - ALOC (1,439): attribution + no resale → same
  - okosodo (998): MIT → free
  - jcp GitHub (2,000): **no LICENSE → legal-risk flag: review before monetised use**
  - WAEC official crawl (1,409): **permission-required → HOLD, do not publish until cleared**
  - nounupdate / noungeeks / exampast / noun exams (~560): third-party → review, publish only
    non-infringing theory/short items, respond to takedowns (policy already in Terms §)
- [x] **D2. Attribution page** `/sources` (new public route, server page + metadata):
  credit each source, state editorial review, repeat takedown contact. (Links from footer.)
- [~] **D3. QA validation queries** — run before any bulk publish (expect **0 rows** each):
  ```sql
  -- mcq without exactly one correct option
  select q.id from questions q
  where q.type='mcq' and q.status='draft' and not exists (
    select 1 from question_options o where o.question_id=q.id and o.is_correct)
    or (select count(*) from question_options o
        where o.question_id=q.id and o.is_correct) > 1;
  -- too few options
  select q.id from questions q where q.type='mcq'
    and (select count(*) from question_options o where o.question_id=q.id) < 2;
  -- duplicate stems (normalized)
  select lower(regexp_replace(trim(stem),'\s+',' ','g')) k, count(*)
  from questions group by 1 having count(*) > 1;
  -- broken FKs / junk
  select id from questions where subject_id is null or topic_id is null
     or char_length(stem) < 15 or char_length(stem) > 2000
     or stem like '%�%';
  ```
  Fix in batches (SQL or Admin editor) until each returns 0.
- [~] **D4. Review workflow in `/admin`**: filter `status=draft` → subject → publish manually in
  batches of ~50; spot-check10 per batch (rendering, answer correctness, encoding).
- [~] **D5. Publish order (by exam value)**:
  1. JAMB/UTME core: Use of English, Mathematics, Physics, Chemistry, Biology, Literature…
  2. WAEC/NECO theory (from non-held sources only — WAEC official stays held)
  3. Post-UTME
  4. long tail
- [ ] **D6. Volume gate before launch**: **≥1,000 published** total, with
  ≥600 JAMB · ≥200 WAEC/NECO · ≥100 Post-UTME, ≥5 subjects with ≥50 questions each.
- [~] **D7. Mock templates**: replace the1 demo row — insert real `mock_templates` +
  `mock_sections` per exam matching the **current official pattern** (verify JAMB's present
  question-count/duration and subject-combination rules from the official syllabus before
  writing rows; same for WAEC/NECO papers and Post-UTME variance by school).
  ```sql
  insert into mock_templates (id, exam_type_id, title, duration_seconds, question_count, config)
  values (gen_random_uuid(), 'utme', 'UTME Full Mock 1', 7200, 180, '{"sections":"…"}');
  -- + matching mock_sections rows; then set config's section→subject/topic rules
  ```
- [ ] **D8. Difficulty pass (optional pre-launch)**: bulk-fill `difficulty` by source heuristics
  (e.g. past-cut-off vs drill) or leave NULL — UI must tolerate NULL either way (verify).
- [~] **D9. Retire demo seed**: the original16 published rows — keep if QA-clean, else set
  `status='draft'` so the public bank is exactly the reviewed set.

## Phase E — Product completeness  *(agent, some blocked by A5)*

- [x] **E1. Enable WAEC + NECO exam types** (`src/lib/store.ts` `EXAM_TYPES`):
  `available: true` for `ssce`/`neco-ssce`; add `postutme` type (bank has `postutme` subject).
- [x] **E2. Board-specific subject selection**: onboarding currently assumes UTME's fixed
 4-subject model — WAEC/NECO need ≥5 subjects from the board's list. Add per-board subject
  lists to `store.ts` and make `Onboarding.tsx` render `SUBJECTS[boardId]`.
- [~] **E3. Verify CBT flows per board**: `cbt` actions are subject-code generic — run
  practice + mock for `waec-*` and `postutme-*` subjects end-to-end; confirm results/progress
  group by board correctly (UI labels: UTME vs SSCE vs Post-UTME).
- [ ] **E4. Freemium edge-case QA** (all against `cbt` v3):
  - quota exhaustion: 21st practice same Lagos day → `practice_limit` message renders
  - day rollover: mock session spanning midnight Lagos → quota counts correctly
  - double-click submit / refresh mid-mock → no double charge of quota, no corrupt session
  - expired session (`expires_at`) → clean resume-or-restart UX
  - anon user → forced to signup with `next` intent preserved (verify post-signup landing)
- [~] **E5. Paystack test-mode rehearsal** (before live keys):
  set `PAYSTACK_SECRET_KEY=sk_test_…` → `/upgrade` → start checkout → complete with test card
  → webhook fires (check `edge_logs`) → `subscriptions` row active → plan badge + limits flip →
  expiry logic simulated (set `ends_at` in past → downgrade works).
- [ ] **E6. Paystack live**: set `PAYSTACK_SECRET_KEY=sk_live_…` (C4), webhook registered (C5),
  one real low-value charge end-to-end (₦1,500 basic), confirm receipt email + entitlement.
- [ ] **E7. Pricing freeze**: basic ₦1,500/30d · premium ₦10,000/365d — confirm final numbers,
  update `plans` rows + Upgrade page copy together (single source: DB).

## Phase F — QA matrix  *(agent runs, user spot-checks)*

- [ ] **F1. Route sweep (prod URL, each = desktop + mobile viewport):**
  | Route | Checks |
  |---|---|
  | `/` | hero renders LCP fast, nav states, all CTAs → correct destinations, footer links |
  | `/register` | validation errors, duplicate-email error, success → `/onboarding` |
  | `/login` | wrong password error, success → `/dashboard`, "forgot" → `/reset` |
  | `/reset` | email sent state, invalid-token state, post-reset login |
  | `/onboarding` | exam type chips, subject picker per board, target score, save → dashboard |
  | `/dashboard` | profile chip, plan badge, stats load, empty-state image |
  | `/practice` | start quota, question nav, answer persistence, submit → results, quota error |
  | `/mock` | template list, timer counts, auto-submit at 0, section nav |
  | `/results/[id]` | score ring, per-question review, explanations, invalid id → graceful |
  | `/progress` | charts load with ≥1 session and with 0 sessions |
  | `/upgrade` | plans render, `?ref=` return path, checkout (E5/E6), post-pay state |
  | `/settings` | edit profile, change password flow, sign-out everywhere |
  | `/admin` | as admin: review/publish/stat tabs; as user: unauthorized |
  | `/topics` + `/topics/[code]` + `/topics/<exam>` | content, internal links, canonical |
  | `/terms /privacy` | readable, contact email, links from footer |
  | `/nope` | custom 404 + "Back to home" |
- [ ] **F2. Browsers**: Chrome, Firefox, Safari (macOS) + Chrome/Safari iOS + Chrome Android
  (test at least one low-end Android profile:360×640,4× CPU throttle).
- [ ] **F3. Network conditions**: offline → app shows failure states (not white screen);
  Slow3G first load acceptable (record Lighthouse metrics).
- [ ] **F4. Accessibility spot-check**: full keyboard pass on practice (tab order, Enter/Space
  answers), focus visible, color contrast on chips, `alt` on images, quiz options as
  radiogroup semantics (verify current markup, fix if missing).
- [ ] **F5. Lighthouse (prod)**: SEO ≥95, Performance ≥80 (mobile), Best Practices ≥90,
  Accessibility ≥90 — record scores; fix anything < target before launch.
- [ ] **F6. Auth lifecycle**: signup → confirm-optional → reset → logout → login on **prod**
  (validates C1/C2); session survives refresh; sign-out clears localStorage everywhere.

## Phase G — Observability  *(agent)*

- [~] **G1. Sentry**: `npx @sentry/wizard -i nextjs` (or manual `sentry.client.config` +
  `sentry.server.config` + `sentry.edge.config`); env `SENTRY_DSN`; set release = git SHA;
  verify an intentional error appears.
- [~] **G2. PostHog** (free tier per budget): install snippet/`posthog-js`; events:
  `signup`, `onboarding_complete`, `practice_start`, `practice_complete`, `mock_start`,
  `mock_complete`, `results_view`, `upgrade_view`, `checkout_start`, `pay_success`,
  `quota_blocked`. No PII in properties.
- [ ] **G3. Uptime**: UptimeRobot (or BetterStack free) → `https://aceminds.name.ng` every 5 min
  → alert email to support mailbox.
- [ ] **G4. Vercel**: enable Speed Insights (optional), bookmark Deployments/Logs/Functions
  pages; set up GitHub deploy status visibility once A1 done (unblocks docs/08 purge workflow).
- [ ] **G5. Weekly ops ritual (post-launch)**: Sentry inbox → GSC coverage → support inbox →
  quota-abuse scan (`cbt` error rates) → backup verification (did Friday's dump land?).

## Phase H — Legal & compliance  *(user approves, agent prepares)*

- [x] **H1. Privacy policy NDPA pass**: confirm it states data controller identity, purposes,
  retention, user rights (access/export/deletion — already referenced), breach contact, and
  that sessions live in `localStorage` (no cookies → no banner required, but say it).
- [x] **H2. Minors clause**: most users are under18 — add parental-consent wording per NDPA
  child-data provisions.
- [x] **H3. Exam-board disclaimer** in footer + Terms: "Not affiliated with, endorsed by, or
  connected to JAMB, WAEC, NECO or any exam body. Past questions are for practice."
- [ ] **H4. Support mailbox live test** (A4): send/receive mail; link it in-app (Settings help).
- [~] **H5. Refund process**: Terms promise7-day refund for erroneous payments — write the
  operational step (Paystack dashboard refund → note in `subscriptions`) so it's executable.
- [~] **H6. D2 attribution page reviewed** against the D1 ledger (licence compliance).

## Phase I — Performance & SEO polish  *(agent, after F baseline)*

- [x] **I1. LCP image**: swap Landing hero `<Box component="img">` → `next/image` with
  `priority`, explicit width/height (asset is `public`-safe or keep `src/assets` import).
- [x] **I2. Code-split Admin**: `next/dynamic(() => import('../../views/Admin'))` in
  `(protected)/admin/page.tsx` (33 kB → out of any student navigation path).
- [x] **I3. JSON-LD**: `WebSite` + `Organization` in root layout (`application/ld+json`);
  optional `Quiz`-style schema on topic pages **only with non-question descriptions**.
- [ ] **I4. Google Search Console**: verify domain (DNS TXT) → submit
  `https://aceminds.name.ng/sitemap.xml` → URL-inspect `/`, `/register`, `/topics` (Index →
  "Discovered" not "Crawled – currently not indexed").
- [~] **I5. Internal linking pass**: home → topics → register CTAs present; every public page
  reachable in ≤2 clicks from `/`.
- [ ] **I6. Re-run F5 Lighthouse** and B5 smoke after I1–I3 (regression gate).

## Phase J — Launch

- [ ] **J1. Launch gates (all must be ✅):** A1–A6 · B3–B5 · C1–C8 · **D6 volume gate** ·
  D3 queries at 0 · E1–E6 · F1–F6 · G1–G3 · H1–H4 · I4.
- [ ] **J2. Content freeze window**:24 h before launch — no imports/publishes, only bugfixes.
- [ ] **J3. Soft launch** to5–10 real users (friends/colleagues) on the live domain for48 h —
  collect friction points (signup confusion, subject choice, price perception), fix, then
  announce publicly.
- [ ] **J4. Public launch**: share → watch GSC "Discovered", PostHog funnel, Sentry, support
  inbox for the first week.
- [ ] **J5. Week-1 daily ritual** (G5) + fix-first policy: any `pay_success` failure or
  data-loss bug = same-day fix.
- [ ] **J6. Retrospective** → move leftover items into the post-launch backlog below; update
  docs/05 milestones with actual dates.

---

## Explicitly OUT of scope for this launch

Mobile apps (aceminds-mobile/terapia-*), school portal / separate admin app, offline mode,
AI tutoring, WAEC-official content (held pending permission), Terapia entirely, institutional
billing, affiliate/referral system, dark-pattern growth features.

## Post-launch backlog (parked, not blocking)

Difficulty tagging at scale · per-topic accuracy analytics · spaced-repetition review mode ·
captcha on signup · Cloudflare-in-front revisit (docs/08) · merge `arena/*` → `main` ·
daily backups · WAEC permission follow-up · jcp licence decision · Post-UTME school-specific packs.

## Critical path (what actually gates launch)

```
A1 Vercel connection ─┐
A3 domain activate ───┼─► B deploy+TLS ─► C auth/URL/secrets ─► F QA on prod ─┐
A5 Paystack keys ─────┘                                                        ├─► J soft launch ► GA
D content pipeline (licence → QA → publish ≥1,000) ──────────────────────────┘
        (longest lead — start in parallel with everything above)
```

**T-shirt effort:** A = user hours · B = half day · C = half day · **D = the real project
(ongoing until D6)** · E =1–2 days · F =1–2 days · G = half day · H = user review · I = half day · J = 48 h soft launch.
