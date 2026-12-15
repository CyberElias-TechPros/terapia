# 02 — Terapia PRD (CBT Mental Wellness Platform)

> Tagline: *Understand yourself. Change your patterns. Build healthier habits.*
> Users: adults, university students, self-development seekers. Model: freemium + premium programmes + professional partnerships.
> **Brand: Terapia — separate from AceMinds (exam platform).**

## 1. Product goal & positioning

A structured, private, clinically-governed CBT **learning and self-help** platform. Not a chatbot, not social media, not motivational quotes.

**Christian and faith-based (owner decision, December 2026).** This is what makes Terapia different from ordinary CBT apps: each lesson teaches a CBT skill and then reads a passage of Scripture beside it. A person is told this before they begin. Scripture is quoted exactly, in the translation the person chooses (KJV, NKJV, NIV, NLT or MSG; KJV first), read in context and offered as an invitation; it is not used as proof of a clinical claim, as a promise of healing, or to suggest that distress shows a lack of faith. Terapia is not a church or pastoral counselling. The rules are in [the skills library](../.agents/terapia-skills/README.md).

**Direction A (MVP):** structured CBT learning + self-help. AI assistant is a later, constrained phase.
**Explicit non-goals:** diagnose or treat mental-health conditions; replace a qualified professional; present unreviewed interventions as validated.

## 2. Clinical scope (must be defined before coding)

- **In scope:** automatic thoughts, cognitive distortions, restructuring, behavioural activation, emotional awareness, problem-solving, relapse prevention.
- **Out of scope / exclusions:** crisis intervention, severe symptom management, medication advice, exposure therapy without professional design, minors without safeguarding strategy.
- **Frameworks:** traditional CBT (core) + behavioural activation; mindfulness/ACT/DBT-informed techniques only where clinically reviewed and clearly labelled.

## 3. Learning architecture — 5 levels (flexible progression, not forced linear)

1. **Understanding yourself** — thoughts, feelings, behaviour, CBT model/triangle.
2. **Recognising patterns** — automatic thoughts, triggers, distortions.
3. **Changing perspectives** — evidence examination, balanced thinking.
4. **Changing behaviours** — activation, problem-solving, behavioural experiments.
5. **Building independence** — independent practice, relapse prevention.

Pathways (later): anxiety, worry, negative thoughts, confidence, stress, procrastination, low mood, perfectionism, emotional awareness, sleep habits, resilience.

## 4. App experiences

### 4.1 User app — MVP
- Welcome/onboarding: what the app can/cannot do, disclaimer, privacy, consent, age confirmation, goals, preferences, notification opt-in
- Dashboard: today's suggested activity, continue learning, daily check-in, exercise shortcuts, progress overview
- Learning library: text lessons, diagrams, quizzes, scenarios, flashcards, bookmarking, completion tracking
- Guided exercises (reusable step engine): instructions, examples, rating scales, free text, save/continue, completion summary, reflection
- Thought records: situation → thoughts → emotions/intensity → evidence for/against → alternatives → balanced thought → re-rate (aim: balanced, not forced positivity)
- Mood tracking (optional): emotion + intensity + optional note/context; history/calendar/trends (never presented as diagnosis)
- Journal (optional): free + guided prompts, tags, search, edit/delete/export
- Goals & activities: small-step planning, behavioural activation schedule, completion + reflection
- Progress: lessons/exercises completed, skills practised, goals, self-reported change
- Privacy controls: export, delete, consent withdrawal, notification settings
- Help: crisis-support entry point (always visible, always free), help centre, professional referral info

### 4.2 Clinical CMS — MVP
Lesson/exercise authoring, evidence + references, clinical review + approval, version control, safety review, publish/unpublish.

### 4.3 Operations — MVP
Account/subscription management, consent records, support requests, security audit, incident management, system config.
**Therapist portal: later, and never auto-grants access to private journals.**

## 5. Intervention library (MVP)

Thought records · CBT triangle · mood tracking · activity planning · thinking-patterns (distortions) · guided journaling.
Each exercise ships with: objective, audience, CBT principle, when to use / when not to, instructions, duration, inputs, example, expected output, reflection, completion criteria, follow-up, safety notes, clinical reviewer.

## 6. Safety, ethics & privacy (P0 — before launch)

- Clear limits + disclaimer; crisis resources (Nigeria-appropriate + region-aware); "this app is not monitored in real time" honesty; safe exit from distressing exercises.
- No guilt-based reminders/streak-shaming; non-stigmatising, culturally sensitive language.
- Data minimisation; explicit consent; RLS; encryption in transit + at rest; export/delete; retention policy; audit trails for privileged access.
- **Journals/mood/thought records are never visible to admins or AI by default.**
- PostHog: never send raw journal/thought content to analytics.
- NDPC compliance + legal/privacy advice before public release; privacy impact assessment.

## 7. AI assistant — later phase (constrained)

Allowed: explain CBT concepts, guide approved thought records, explain distortions, organise reflections, find lessons, summarise completed exercises.
Prohibited: diagnose, prescribe, invent interventions, act as sole crisis mechanism. Needs approved-content KB, safety checks, human-reviewed policies, transparent memory (inspectable/deletable/disablable).

## 8. Freemium entitlements

| Feature | Free | Premium |
|---|---|---|
| CBT education | Selected lessons | Full library |
| Thought records | Basic | Advanced |
| Mood/journal | Basic/limited | Extended |
| Pathways | Introductory | Full access |
| Crisis/safety info | **Always free** | Always free |

## 9. User stories + acceptance criteria (MVP slice)

1. **Onboard with consent:** As a new user, I learn the app's limits, give consent, set a goal → dashboard suggests a first lesson. *AC: consent record stored; disclaimer shown; skippable optional questions.*
2. **Complete a thought record:** As a user, I walk through the step-by-step flow (seven steps in the web app) → save draft → revisit → see before/after emotion ratings. *AC: autosave; private to me (RLS); exportable; deletable.*
3. **Mood check-in:** As a user, I record mood + intensity + optional note → see history. *AC: skippable; trends labelled as reflections, not diagnosis.*
4. **Lesson progress:** As a user, I finish a lesson + knowledge check → progress updates. *AC: completion tracked; no implication that completion = clinical improvement.*
5. **Crisis access:** As a distressed user, I tap crisis support → see region-appropriate resources immediately. *AC: reachable in ≤2 taps from any screen; never paywalled.*

## 10. Non-functional requirements

- Calm, spacious, accessible (WCAG 2.2 AA); reduced-motion support; low-bandwidth + offline lessons.
- Encryption, RLS, strict admin permissions, secure backups, incident response plan.
- Clinical content versioned; every published exercise has a named clinical reviewer. **Not met at launch:** the owner put Terapia live on 15 December 2026 with the lessons unreviewed (see [the roadmap](16-terapia-roadmap.md)). The app says so on its About page and names a reviewer only when a review has happened.

## 11. Out of scope (MVP)

AI assistant, therapist portal, group programmes, diagnosis/treatment claims, unguided exposure work, social features.
