# 03 — Technical Architecture

## 1. Stack (locked)

| Layer | Technology |
|---|---|
| Web | React + TypeScript + Next.js App Router (aceminds-web, Vercel) · Vite (terapia-web) |
| Mobile | React Native + Expo (Android + iOS) |
| UI | MUI (web) / NativeWind (mobile); Framer Motion / Reanimated |
| Backend | Supabase — Postgres, Auth, Storage, Edge Functions (Deno) |
| Payments | Paystack (server-side verify + webhooks) |
| Analytics | PostHog (separate projects; Terapia = privacy-strict) |
| Errors | Sentry (separate projects) |
| CI/CD | GitHub Actions; Cloudflare preview deploys |

## 2. System diagram (per product)

```
[Web / Mobile / Admin]
        │  HTTPS (Supabase client + Edge Functions)
        ▼
[Supabase project — SEPARATE per product]
  Auth · Postgres (RLS) · Storage · Edge Functions
        │                │
        ▼                ▼
  Paystack          PostHog / Sentry
  (verify+webhook)  (no sensitive content)
```

No shared DB, no shared Auth, no shared Storage. Shared `packages/*` contain **engineering utilities only** — never domain data.

## 3. Repo structure

```
aceminds/
├── apps/aceminds-web, aceminds-mobile, aceminds-admin
├── apps/terapia-web, terapia-mobile, terapia-admin
├── packages/shared-types, validation, ui, api-client
├── supabase/aceminds/{migrations,functions,seed}
├── supabase/terapia/{migrations,functions,seed}
└── docs/
```

Each app builds/deploys independently. Supabase migrations are versioned per product.

## 4. Backend patterns

- **Modular monolith per product** (no microservices at MVP).
- **Edge Functions** for: exam session create/score, Paystack verify/webhook, admin publish, Terapia consent/export/delete, AI gateway (later).
- **RLS everywhere:** students see only own sessions/responses; Terapia users see only own journals/moods/records; admins via role checks in functions.
- **Server deadlines:** `exam_sessions.expires_at` generated server-side; client timer is display-only.
- **Idempotency:** submission + payment webhooks use unique constraints + transaction-safe scoring.
- **Validation:** Zod in `packages/validation`, mirrored in Edge Functions.
- **Secrets:** service-role keys only in Edge Functions / CI; never in client bundles.

## 5. API design

REST-ish via Edge Functions + PostgREST. Versioned (`/v1/`), JSON, standard error envelope `{ error: { code, message } }`, auth via Supabase JWT. Full endpoint lists: AceMinds in `01-aceminds-prd.md §8`; Terapia mirrors it (auth, consent, pathways, lessons, exercises, mood, journal, progress, subscriptions, admin).

## 6. Environments

**Free-tier constraint:** 2 Supabase projects total (aceminds, terapia) — one per product, serving as dev+prod until revenue. Add staging/prod projects only when upgrading Supabase. Apps use Cloudflare Pages preview builds per PR (free). Env vars per app via Cloudflare Pages + `.env` (never committed). Seed data per env.

Domains: **aceminds.name.ng** (AceMinds), **terapia.name.ng** (Terapia) — both paid, pending activation.

## 7. Security baseline (both)

RLS, role-based access, encryption in transit/at rest, rate limiting, input validation, audit logs, dependency scanning, OWASP ASVS alignment, backup/restore drills, incident response runbook.
**Terapia adds:** consent records, data minimisation, export/delete flows, retention policy, no admin/AI journal access, privacy impact assessment, NDPC compliance.

## 8. Testing strategy

- Unit (Vitest): exam-engine scoring, exercise step logic, validation schemas.
- Integration: Edge Functions + RLS (prove isolation), Paystack webhook replay.
- E2E (Playwright): register → practice → mock → results; onboard → thought record → export.
- Manual QA: low-end Android, offline, timer expiry, restore, accessibility (screen reader, keyboard, contrast).
- Terapia adds: clinical review sign-off, crisis-flow test, privacy audit (analytics payload inspection).

## 9. Observability

Sentry (errors/performance), PostHog (funnels: registration → first practice / first exercise), Supabase logs + audit tables, uptime checks. Terapia PostHog: event names + counts only — **no free-text journal/thought content**.

## 10. Future (post-MVP)

QTI 3.0 import/export (AceMinds), offline-first sync (SQLite/PouchDB pattern), AI gateway with approved-content RAG (Terapia), Keycloak only if multi-tenant exam-centre needs emerge — not at MVP.
