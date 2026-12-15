# 05 — Roadmap & Milestones (28 weeks, two launches)

> Estimates for a small focused team. Terapia may extend for clinical review. AceMinds launches first.

## Phase 0 — Shared preparation (Weeks 1–2)

- [x] Finalise both PRDs (this pack)
- [x] Domains locked + paid: aceminds.name.ng, terapia.name.ng (pending activation)
- [ ] Brand identities + design systems (both products)
- [ ] User journeys + screen inventories + wireframes
- [ ] Architecture + DB + security standards locked (free-tier stack, §3.1 of Master Plan)
- [ ] GitHub repo, Supabase free projects ×2 (aceminds, terapia), Cloudflare Pages, Paystack test keys, PostHog/Sentry
- [ ] Terapia clinical framework commissioned (framework, curriculum, exercise library, safety protocol)

## Project A — AceMinds (Weeks 3–14)

| Weeks | Deliverable | Exit criteria |
|---|---|---|
| 3–4 | Auth, profiles, onboarding, dashboard | Student can register → select JAMB → see dashboard |
| 5–6 | Question bank + admin CMS | Admin can import → review → publish questions |
| 7–9 | CBT engine + scoring | Mock with timer/autosave/restore/auto-submit + server scoring |
| 10–11 | Results + analytics | Score, breakdowns, weak topics, history |
| 12 | Paystack + subscriptions | Free/premium entitlements enforced server-side |
| 13 | Security, perf, QA | RLS audit, load test, low-end Android, a11y pass |
| 14 | Closed beta → launch | Beta cohort completes mocks; production deploy |

**Post-MVP:** WAEC/NECO content → school portal → AI tutor → adaptive practice → leaderboards → offline bank → institutional licensing.

## Project B — Terapia (Weeks 15–28)

> **Superseded for Terapia.** The current order of work is in [the Terapia roadmap](16-terapia-roadmap.md). The table below is kept as the original plan.

| Weeks | Deliverable | Exit criteria |
|---|---|---|
| 15–16 | Clinical requirements + design | Framework + curriculum + safety protocol approved |
| 17–18 | Auth, consent, privacy | Consent records, RLS, export/delete working |
| 19–20 | Pathways + lessons + CMS | Level 1–2 content published via clinical review |
| 21–22 | Thought records + exercises | Step engine + 6 MVP exercises live |
| 23–24 | Mood, journal, progress | Optional tracking + progress dashboard |
| 25 | Subscriptions + notifications | Paystack + opt-in reminders (no guilt mechanics) |
| 26–27 | Clinical review, security, QA | Professional sign-off, privacy audit, crisis-flow test |
| 28 | Controlled beta → launch readiness | Beta feedback + incident runbook proven |

**Post-MVP:** more pathways → personalised recommendations → constrained AI assistant → professional referrals → therapist-supported (consent-gated) → localisation.

## MVP feature matrix

| Feature | AceMinds MVP | Terapia MVP |
|---|---|---|
| Auth + profiles + dashboard | ✅ | ✅ |
| Core library | Questions | CBT lessons |
| Interactive core | CBT exams | Guided exercises |
| History | Exam attempts | Exercise/journal history |
| Analytics | Scores/subjects | Learning/self-reported progress |
| Admin CMS | ✅ | ✅ (clinical) |
| Payments | ✅ | ✅ |
| AI | ❌ | ❌ |
| Offline | Practice content | Selected lessons |
| Portals | Later (schools) | Later (therapists) |

## Launch gates (both products must pass their own checklist)

Functional · auth · access-control · payment · mobile · accessibility · performance · backup-restore · incident procedures.
**AceMinds adds:** exam-integrity + content-accuracy review (subject experts).
**Terapia adds (critical):** privacy testing, clinical content approval, crisis-flow verification, NDPC/legal sign-off.

## Milestone tracker (update as shipped)

- [x] Both PRDs finalised · [x] Domains locked + paid (aceminds.name.ng, terapia.name.ng) · [x] AceMinds design system + screens (web)
- [x] Monorepo + app scaffold (`apps/aceminds-web` — full student flow, demo mode)
- [x] AceMinds DB migrations + seed (`supabase/aceminds/` — schema, RLS, 16-question bank, plans)
- [x] CBT engine Edge Function (`cbt` — server deadlines, server scoring, no answer keys to client)
- [x] Web app wired for remote mode (auto-fallback to demo without env keys)
- [x] Apply migrations to a live Supabase project + deploy `cbt` (aceminds `xflxghjvzciwafxvbcwv`, function ACTIVE — see `supabase/README.md`)
- [x] Admin CMS UI (question import/review/publish) — `/admin` review queue with status lanes, search, subject filter, bulk publish
- [x] Paystack checkout + webhooks — `cbt.checkout` + `paystack` webhook (HMAC verify + verify-API + idempotent activation) **deployed**; live charges activate once `PAYSTACK_SECRET_KEY` is set
- [x] Question bank at scale — **20,278 Qs / 81,134 options** (okosodo + ALOC + smartest pulls; smartest syllabus topics → 316 total)
- [x] Durable progress + analytics server-side — `practice_logs`/attempt history (0005), `cbt.stats` (streaks, week, subject accuracy, weak-topic gate), Progress page
- [x] Account flows — password reset (`/reset`), Settings (profile, password, subscription, sign out), Legal pages (terms/privacy)
- [x] Admin tooling — Reports queue (resolve/dismiss/archive) + Stats tab on `/admin`
- [ ] Deploy frontend to production (Vercel/Cloudflare) + point auth site_url at the domain
- [ ] Content review pass: promote draft bank → published via Admin CMS (20,262 drafts await subject review)
- [x] Terapia (wellness) DB + privacy arch (`twijkfnerqpepglyejwe` — 3 migrations applied, owner-only RLS, seed content) · [ ] Terapia MVP built
