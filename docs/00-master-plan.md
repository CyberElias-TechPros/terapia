# 00 — Master Plan

## 1. Vision

Build two products that share engineering quality but never share user data:

1. **AceMinds** — the Nigerian exam-prep ecosystem students trust to walk into a CBT hall calm and prepared.
2. **Terapia** — a calm, private, clinically-governed CBT learning companion that teaches people to understand and change unhelpful thinking patterns.

## 2. Why two products, not one app

| Dimension | AceMinds (exam) | Terapia (CBT therapy) |
|---|---|---|
| Core risk | Exam integrity, answer-key leakage, score manipulation | Clinical safety, privacy breach, harmful advice |
| Data sensitivity | Medium (scores, emails) | **High** (journals, mood, thought records) |
| Oversight | Subject-matter experts | Qualified mental-health professionals |
| UX | Dense, fast, distraction-free exam mode | Spacious, calm, non-judgmental, no guilt mechanics |
| Regulation | NDPC + exam-body IP/licensing | NDPC + clinical governance + app-store health policies |
| Success metric | Score improvement, retention | Skill acquisition, self-reported usefulness — **never** screen time |

Merging them would couple the highest-risk data with the lowest-risk product. Separation is a safety decision, not just branding.

## 3. Shared foundation vs. independent products

### 3.1 Free-tier-first budget (personal experiment — $0/mo until revenue)

Domains locked: **aceminds.name.ng** (exam), **terapia.name.ng** (wellness).

| Service | Free tier | Plan |
|---|---|---|
| Supabase | 2 projects, 500 MB DB, 5 GB egress each | **1 project per product** (no separate dev/prod at first — use branches/`dev` schema; upgrade only on traction) |
| Cloudflare Pages | Unlimited sites, 500 builds/mo | Web deploys for both products + preview builds |
| GitHub | Actions free (public; 2k min private) | CI/CD monorepo |
| PostHog | ~1M events/mo | Separate projects per product (wellness: privacy-strict config) |
| Sentry | Free error quota | Separate projects per product |
| Paystack | No monthly fee — ₦ per transaction | Costs only when a student actually pays |
| Expo EAS | 30 build min/mo | Mobile builds for both |
| Email | Supabase Auth SMTP (limited) or Resend free tier | Transactional mail |

**Upgrade triggers (not before):** paying customers > free-tier limits, 2nd Supabase project needed, build minutes exceeded, clinical/legal review costs for Terapia launch.

**Costs we will still pay (unavoidable, small):** domains (~paid once), and later possibly clinical review for Terapia before public launch.

**Shared (engineering-foundation):**
- TypeScript strict mode, ESLint/Prettier, Vitest + Playwright conventions
- CI/CD (GitHub Actions), preview deploys, Sentry + PostHog setup patterns
- Design principles (accessibility WCAG 2.2 AA, mobile-first, low-end Android)
- `packages/ui` primitives, `packages/validation`, `packages/shared-types` (non-sensitive only)

**Independent (per product):**
- Supabase project, Postgres DB, Auth users, Storage buckets, Edge Functions
- Paystack plans/entitlements, PostHog project, Sentry project
- Domains, brand, content, admin roles, RLS policies, audit logs

## 4. Technology strategy (locked)

| Layer | Choice | Why |
|---|---|---|
| Web | React + TypeScript + **Next.js (App Router)** for aceminds-web · Vite for terapia-web (until built) | SSR/SEO: per-route metadata, prerendered topic pages, sitemap/robots (aceminds migrated 2026-12) |
| Mobile | React Native + Expo | One codebase, Android+iOS, OTA updates |
| UI | MUI (web) / NativeWind (mobile) + Framer Motion / Reanimated | Consistent, accessible, animated |
| Backend | Supabase (Postgres, Auth, Storage, Edge Functions) | Managed, RLS-native, fast to ship |
| Payments | Paystack | Nigerian subscriptions, server-side verification |
| Hosting | Vercel (Pro-vs-Hobby decision pending, see `docs/08`) | Managed Next.js deploys; Cloudflare revisited later if traffic justifies |
| Analytics | PostHog | Product analytics (privacy-conscious config for Terapia) |
| Monitoring | Sentry | Error + performance tracking |

> Note: Vercel + Cloudflare was the locked decision; **revised 2026-12** — `aceminds-web` migrated Vite → **Next.js on Vercel** for maximum SEO (user decision). `terapia-web` stays Vite until it is built.

## 5. Launch sequencing

**AceMinds first** (Weeks 3–14): no clinical dependencies, clear exam-integrity rules, content is the moat.
**Terapia second** (Weeks 15–28): needs clinical framework, consent/privacy architecture, professional review before launch.

Planning/design for both can run in parallel Weeks 1–2; code for Terapia starts after AceMinds MVP is in beta.

## 6. MVP boundaries (what we will NOT build first)

**AceMinds MVP excludes:** AI tutor, school portal, leaderboards, live classes, social/messaging, complex gamification.
**Terapia MVP excludes:** AI assistant, therapist portal, group programmes, diagnosis/treatment claims, exposure exercises without clinical sign-off.

Rule: *No feature is complete because the UI looks finished.* It needs backend logic, validation, permissions, error handling, and tests.

## 7. Monetisation (separate systems, shared provider)

- **AceMinds:** Free (limited daily practice) · Basic · Premium (full mocks + analytics) · School (bulk + reporting). Test ₦1,500/mo, ₦3,500/qtr, ₦10,000/yr — hypotheses, not final prices.
- **Terapia:** Free (intro lessons + basic exercises) · Premium (full programmes) · Advanced · Professional partnership. Crisis/safety info is **always free**. No pressure tactics on vulnerable users.
- Both: server-side Paystack verification, webhooks, entitlements on backend (never a frontend boolean), renewal/expiry/refund handling.

## 8. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Past-question copyright (JAMB/WAEC/NECO) | Source/licence tracking per question; permission before redistribution; original questions where rights unclear |
| Answer-key leakage in mock exams | Server-controlled sessions; correct answers never sent to client; RLS + Edge Functions |
| Terapia clinical harm | Clinical governance, content versioning, crisis resources, no diagnosis/treatment claims, professional review gate |
| Terapia privacy breach | Separate DB, RLS, encryption, minimal collection, export/delete, audit trails, no admin/AI access to journals by default |
| Low-end Android + unstable internet (NG) | Mobile-first, lightweight, offline practice cache, autosave + restore, low-data mode |
| Brand confusion (two "CBT"s) | Separate Terapia brand name; AceMinds = Computer-Based Testing only |

## 9. Success metrics

**AceMinds:** registration completion, first-practice completion, questions/student, mocks completed, score improvement across repeats, WAU, free→premium conversion, renewal, content correction rate.
**Terapia:** onboarding completion, lessons/exercises completed, self-reported usefulness, voluntary continued engagement, privacy/safety incidents, clinical review outcomes. *Never* screen time or journal volume as proof of improvement.

## 10. Immediate next steps

1. ✅ Domains ordered: aceminds.name.ng + terapia.name.ng (paid, pending activation) — trademark check optional at personal-experiment stage.
2. Create GitHub repos / confirm monorepo split plan.
3. Provision **2 Supabase free projects** (aceminds, terapia) — one per product, no separate prod yet (§3.1).
4. Finalise AceMinds PRD → design system → DB migrations → auth slice.
5. Commission Terapia clinical framework (framework, curriculum, exercise library, safety protocol) — parallel track, blocks Terapia coding.
