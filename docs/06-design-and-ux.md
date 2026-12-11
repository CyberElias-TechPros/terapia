# 06 — Design & UX (two systems, one quality bar)

> Shared engineering quality, **not** shared visual identity. Both mobile-first, accessible (WCAG 2.2 AA), usable on low-end Android.

## 1. AceMinds — confident, energetic, high-density

- **Feel:** focused exam tool. Fast navigation, excellent readability, distraction-free exam mode.
- **Layout:** dense dashboards where useful; exam screen = question + options + timer + number grid, nothing else.
- **Motion:** minimal in exam mode (no distractions); subtle transitions elsewhere.
- **Key screens:** landing · register/login · onboarding (exam/subjects/target) · dashboard · exam library · subject/topic practice · CBT exam · results/analytics · subscription · profile · admin dashboard · CMS · (later) school portal.

## 2. Terapia — calm, reassuring, spacious

- **Feel:** private, non-judgmental. Gentle animations, comfortable type, generous whitespace.
- **Layout:** one primary action per screen; progress without pressure; no streak-shaming or guilt copy.
- **Motion:** slow, soft; respects reduced-motion.
- **Key screens:** landing · register + consent · onboarding (goals/preferences) · dashboard · pathways · lesson reader · exercise flow · thought record · mood check-in/history · journal · goals/activities · progress · profile/settings/privacy · help + crisis support · pricing/subscription · clinical CMS · operations.

## 3. Shared design-system rules

- Tokens: colour, type scale, spacing, radii, shadows, motion — per product, never mixed.
- Components: buttons, inputs, cards, nav, charts, progress, modals, loading/error/empty/success states.
- Accessibility: semantic labels, keyboard nav, focus indicators, large touch targets, colour-blind-safe palettes, text resizing, captions/transcripts.
- Content: plain language, reading-level standards, culturally relevant examples (NG context first).

## 4. Screen inventory (MVP)

| AceMinds | Terapia |
|---|---|
| Landing, auth, onboarding, dashboard | Landing, auth + consent, onboarding |
| Exam library, practice, CBT exam, results | Pathways, lesson reader, exercise flow |
| Performance, subscription, profile | Thought records, mood, journal, goals |
| Admin dashboard, question CMS | Progress, settings/privacy, crisis support |
| | Clinical CMS, operations |

## 5. UX acceptance checklist (per screen)

Purpose clear · primary action obvious · required vs optional inputs marked · error recovery obvious · exit/return behaviour defined · offline behaviour defined · accessible · plain language · minimal cognitive load.
