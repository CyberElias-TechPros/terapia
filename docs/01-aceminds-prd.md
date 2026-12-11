# 01 — AceMinds PRD (Computer-Based Testing & Exam Prep)

> Tagline: *Prepare smarter. Practice better. Achieve more.*
> Users: students (primary), schools/teachers/admins (later). Model: freemium + premium + school plans.

## 1. Product goal

Help Nigerian students prepare for JAMB UTME (launch), then WAEC, NECO, Post-UTME — by practising real-format CBT exams, understanding mistakes, and improving scores measurably.

## 2. Users & personas

- **Student (MVP):** preparing for JAMB; low-end Android, intermittent data; wants timed mocks + explanations.
- **Admin/content manager (MVP):** creates, reviews, publishes questions; needs bulk import + approval workflow.
- **Teacher/school (Phase 2):** assigns tests, tracks class performance.

## 3. Exam strategy

Board-independent engine. Hierarchy: **Exam Board → Exam Type → Subject → Topic → Question**.
Launch: JAMB UTME. Phase 2: WAEC, NECO. Phase 3: Post-UTME. Future: NABTEB, IELTS/TOEFL, professional exams.
No hardcoded JAMB/WAEC/NECO engines — exam rules (subjects, counts, duration, formats) are **configurable** via `mock_templates`.

## 4. App experiences

### 4.1 Student app (web + mobile) — MVP
- Registration, login, password recovery, onboarding (exam selection, subjects, target score)
- Dashboard: continue learning, last mock score, recommended practice, weekly activity
- Practice: by subject/topic/year; instant feedback + explanations; retry incorrect
- Full CBT mock: timer, prev/next, question-number grid, answered/unanswered, flag-for-review, autosave, restore after interruption, auto-submit on expiry
- Results: total score, correct/incorrect, subject breakdown, explanations, weak topics, recommendations
- Subscription: plan comparison, Paystack checkout, manage/cancel, transaction history
- Profile/settings, offline practice cache (approved content only)

### 4.2 Admin portal + CMS — MVP
- User/account management, audit logs
- Exam boards/types, subjects, topics management
- Question CRUD, CSV/spreadsheet bulk import, images/diagrams/audio, LaTeX maths
- Review workflow: **Draft → Review → Approved → Published → Archived** (nothing goes live on upload)
- Answer keys, explanations, source/licence records, duplicate detection, correction tracking
- Mock template builder, subscription/payment oversight, reports

### 4.3 School/teacher portal — Phase 2 (not MVP)
School registration, teacher accounts, classes, assignments, class performance, school reports.

## 5. The CBT engine (core IP)

Three modes:

| Mode | Feedback | Use |
|---|---|---|
| Practice | Immediate answers + explanations | Learning |
| Timed practice | Per settings (immediate/end) | Exam conditioning |
| Full mock | After submission only | Realistic simulation |

**Non-negotiable rules:**
1. Sessions created/controlled by backend; deadlines are **server-generated** (`expires_at`).
2. Answers autosaved progressively; interrupted sessions restorable without corruption.
3. Correct answers **never** sent to client during protected exams.
4. Scoring on server; idempotent submission; duplicate submissions rejected.
5. Submitted exams preserve original question versions (immutable snapshots).
6. Randomised questions/options where appropriate; supports MCQ, multiple-response, theory (WAEC/NECO), images, maths notation.

## 6. Question bank

Each question: text, options, correct answer, explanation, subject, topic, exam type, year, difficulty, source + licence, status, version history.
Import formats: CSV, JSON, (later) QTI 3.0 / Moodle XML / GIFT. Maths via KaTeX/MathJax. Media in Supabase Storage.

## 7. Freemium entitlements (backend-enforced)

| Feature | Free | Premium |
|---|---|---|
| Practice | Limited daily allowance | Higher/unlimited |
| Explanations | Basic | Full |
| Mock exams | Limited | Expanded |
| Analytics | Basic | Detailed + recommendations |
| Offline | Limited | Expanded |

## 8. API surface (Edge Functions / PostgREST)

```
/auth/register, /auth/login
/examinations, /examinations/:id/subjects
/practice/start, /practice/:id/answer, /practice/:id/submit
/mock/start, /mock/:id/questions, /mock/:id/answer, /mock/:id/flag, /mock/:id/submit, /mock/:id/restore
/results, /results/:id, /performance
/subscriptions, /payments/initialize, /payments/verify, /payments/webhook
/admin/questions, /admin/questions/import, /admin/questions/review, /admin/questions/publish
```

## 9. User stories + acceptance criteria (MVP slice)

1. **Register & onboard:** As a student, I create an account, select JAMB UTME + subjects, set target score → dashboard shows my exam + subjects. *AC: email verification works; profile saved; RLS isolates my data.*
2. **Practice with feedback:** As a student, I start subject practice → answer → see correct answer + explanation immediately. *AC: explanation only after answer; progress saved.*
3. **Take a mock:** As a student, I start a timed mock → navigate/flag/autosave → submit → see score + breakdown. *AC: no answer keys in API responses; server deadline enforced; restore works after refresh/kill; auto-submit on expiry.*
4. **Admin publish flow:** As an admin, I import questions → review → approve → publish. *AC: draft questions invisible to students; audit log records each transition.*
5. **Subscribe:** As a student, I pay via Paystack → premium entitlements unlock. *AC: server-side verification; webhook idempotent; entitlements checked server-side.*

## 10. Non-functional requirements

- Mobile-first, works on low-end Android; offline practice + sync; autosave resilience.
- RLS on all student data; service-role keys never on client; rate-limited sensitive endpoints.
- Audit trail for admin actions; backups + restore tested.
- WCAG 2.2 AA; PostHog + Sentry instrumented.

## 11. Out of scope (MVP)

AI tutor, leaderboards, school portal, live classes, social features, affiliate system, adaptive practice (Phase 2+).
