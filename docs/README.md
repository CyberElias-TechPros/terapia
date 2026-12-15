# AceMinds + Terapia — Two-Product Master Plan

> Source blueprint: `README.md` (2-product development blueprint)
> This folder turns that blueprint into build-ready planning documents.

## What we're building

Two **independent** products. Shared engineering standards, separate everything else.

| | Product 01 — AceMinds | Product 02 — Terapia |
|---|---|---|
| **Full name** | AceMinds — Computer-Based Testing & Examination Preparation | Terapia — CBT Mental Wellness Platform |
| **Tagline** | *Prepare smarter. Practice better. Achieve more.* | *Understand yourself. Change your patterns. Build healthier habits.* |
| **Domain** | Nigerian exam prep: JAMB UTME → WAEC → NECO → Post-UTME | Guided CBT learning & self-help |
| **Users** | Students, schools, teachers, admins | Adults, university students, self-development users |
| **Business model** | Freemium + premium + school plans | Freemium + premium programmes + professional partnerships |
| **Launch order** | **First** (fewer clinical dependencies) | **Second** (needs clinical review, privacy assurance) |
| **Brand** | AceMinds (locked) | Terapia (locked) |
| **Domain** | aceminds.name.ng (paid, pending activation) | terapia.name.ng (paid, pending activation) |
| **Budget** | $0/mo — free tiers only until revenue | $0/mo — free tiers only until revenue |

## The one rule that governs everything

> **Never put mental-health journals and exam records in the same database.**
> Separate deployments · separate databases · separate credentials · separate permissions.

Shared: dev tools, CI/CD, design principles, testing conventions.
Not shared: domain data, auth users, storage buckets, RLS policies, entitlements.

## Document map

| # | Document | What it answers |
|---|---|---|
| 00 | [Master Plan](00-master-plan.md) | Strategy, decisions, risks, sequencing |
| 01 | [AceMinds PRD](01-aceminds-prd.md) | Exam platform: users, features, CBT engine, acceptance criteria |
| 02 | [Terapia PRD](02-terapia-prd.md) | CBT wellness: clinical scope, safety, features, acceptance criteria |
| 03 | [Technical Architecture](03-technical-architecture.md) | Stack, repo layout, APIs, security, infra |
| 04 | [Database Design](04-database-design.md) | Full schemas for both products |
| 05 | [Roadmap & Milestones](05-roadmap-and-milestones.md) | 28-week plan, MVP boundaries, gates |
| 06 | [Design & UX](06-design-and-ux.md) | Two distinct design systems, screen inventories |
| 07 | [Dataset Sources](07-dataset-sources.md) | Question-bank sources, licences, import status |
| 08 | [Deployment & Hosting](08-deployment-and-hosting.md) | Vercel/Cloudflare verdict, ready project settings |
| 09 | [Production Roadmap](09-aceminds-production-roadmap.md) | **Current → launch: micro-step checklist by phase** |
| 10 | [Operations Runbook](10-aceminds-operations-runbook.md) | The owner's steps on live: deploys, SQL, checks |
| 11 | [Gap Audit](11-aceminds-gap-audit.md) | What was checked and fixed, by user journey (December 2026) |
| 12 | [Skills and Gaps](12-aceminds-skills-and-gaps.md) | The 24 agent skills, and what the app still lacks by area |
| 13 | [Data Breach Plan](13-aceminds-data-breach-plan.md) | What to do, in order, if personal data is exposed; what a lawyer must still confirm |
| 14 | [Launch Plan](14-aceminds-launch-plan.md) | Who to invite first, free channels, the funnel to watch, week by week |
| 15 | [Terapia Web: First Slice](15-terapia-web-first-slice.md) | What the Terapia web app does today, the decisions, what was checked, what blocks release |
| 16 | [Terapia Roadmap](16-terapia-roadmap.md) | Order of work for Terapia: four gates, what can start now, owner decisions, risks, what is not being done |

## Repo layout (this repo = monorepo shell, two deployables)

```
terapia/
├── README.md                  ← original blueprint (source of truth for vision)
├── docs/                      ← planning documents (this folder)
├── apps/
│   ├── aceminds-web/           ← Next.js App Router + TS (student + landing, SEO-first)
│   ├── aceminds-mobile/        ← React Native + Expo (student)
│   ├── aceminds-admin/         ← Admin + CMS + school portal (later)
│   ├── terapia-web/          ← React + Vite + TS (user + landing)
│   ├── terapia-mobile/       ← React Native + Expo (user)
│   └── terapia-admin/        ← Clinical CMS + operations
├── packages/
│   ├── shared-types/          ← TS types (non-sensitive, shared)
│   ├── validation/            ← Zod schemas
│   ├── ui/                    ← primitives only (no domain logic)
│   └── api-client/            ← typed Supabase client helpers
└── supabase/
    ├── aceminds/               ← migrations + edge functions (exam DB)
    └── terapia/              ← migrations + edge functions (Terapia DB)
```

> Long-term, split into `aceminds-platform/`, `terapia-platform/`, `engineering-foundation/` repos per README §10. Until then, this monorepo enforces separation by folder + separate Supabase projects.

## Decisions locked (README §13)

- Web: React + TypeScript + Next.js (aceminds-web; Vite until terapia-web is built) · Mobile: React Native + Expo
- Backend: Supabase (PostgreSQL + Auth + Storage + Edge Functions)
- Hosting: Vercel for aceminds-web (see docs/08) · Payments: Paystack · Analytics: PostHog · Errors: Sentry
- Architecture: modular monolith per product · First launch: AceMinds

> **Live plan:** [09-aceminds-production-roadmap.md](09-aceminds-production-roadmap.md) is the
> active checklist from today's state to AceMinds public launch — start there.

## Next actions (in order)

1. ✅ This planning pack (docs/00–06)
2. ✅ Domains locked: **aceminds.name.ng** (exam) · **terapia.name.ng** (wellness) — paid, pending activation
3. Create Supabase projects (free tier = 2 projects: one per product — see [Architecture §11](03-technical-architecture.md))
4. Scaffold `apps/aceminds-web` + auth + dashboard (first vertical slice)
5. Design AceMinds DB migrations → seed JAMB subjects/topics → CBT engine
6. In parallel: Terapia clinical framework + content governance (before any Terapia code)

> **Budget: personal experiment — free services only.** Stack chosen to fit $0/mo until revenue: Supabase Free, Cloudflare Pages, GitHub, PostHog Free, Sentry Free, Paystack (pay-per-transaction only). See [Master Plan §3.1](00-master-plan.md).

See [Roadmap](05-roadmap-and-milestones.md) for week-by-week milestones.
