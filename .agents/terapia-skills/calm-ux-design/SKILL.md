---
name: calm-ux-design
description: Design Terapia screens that are quiet, clear and never press a person to stay, return or pay, in the existing MUI theme and on a small phone first. Use when adding or changing any screen, flow, notification, empty state or progress display.
---

# Calm, no-pressure screen design

## When to use

- A new screen or a change to a flow.
- Anything that shows progress, history or counts.
- Reminders, notifications, upgrade prompts or onboarding.

## Where things are in Terapia

- Colours, type and spacing: `terapia/terapia_design_system.md`, implemented in `apps/terapia-web/src/theme.ts` and `apps/terapia-web/src/app/globals.css`. Mock-ups sit beside the design system file.
- Shared pieces: `apps/terapia-web/src/components/bits.tsx`, `apps/terapia-web/src/components/Header.tsx`, `apps/terapia-web/src/components/AppNav.tsx`.
- Design rules: `docs/06-design-and-ux.md`. Hard rules: no streaks, guilt or urgency (`docs/02-terapia-prd.md` section 6).
- Tests check every screen at 360 px for sideways scroll and for the crisis button.

## Rules

1. One main action per screen. Everything else is quieter or on another screen.
2. Design at 360 px wide first, for one thumb, with touch targets at least 48 px.
3. No streaks, badges, points, levels to unlock, leaderboards, confetti or countdowns. Progress is a plain count with no judgement attached.
4. Nothing that makes leaving feel like failing: no "are you sure you want to give up?", no guilt in empty states, no red badges for things not done.
5. No dark patterns: no pre-ticked boxes, no hidden decline, no fake scarcity, no making delete or cancel harder than sign-up.
6. Reminders are off by default, set by the person, worded neutrally, and easy to turn off. Never "we miss you".
7. Every flow can be paused and resumed without loss. Every exercise shows where you are and how much is left.
8. Calm visuals: the theme's greens and off-white, generous space, no bright red except for real errors. The crisis colour is used only for crisis support.
9. Motion is slow, small and optional; honour the reduced-motion setting. Nothing flashes or moves on its own except the breathing guide.
10. History of moods and records is shown as the person's own notes, never as a chart of how well they are doing, unless the clinician designs it.
11. Empty states say what the thing is for and offer one gentle first step.
12. Use MUI components and theme values. Do not paste markup from the mock-ups or add another styling system.

## Steps

1. Name the screen's one main action.
2. Sketch it at 360 px using existing components.
3. Check it against rules 3 to 6 as if you were using it on a bad day.
4. Build it, then look at it on phone and desktop sizes, with large text and reduced motion on.
5. Add it to the browser tests.

## Done means

- One main action, no sideways scroll at 360 px, crisis button present.
- Nothing on the screen presses the person to stay, return or pay.
- Works with large text and reduced motion.

## Left out on purpose

- Hook models, variable rewards, habit loops and engagement-driven onboarding (some sources teach these): they are what Terapia is built to avoid.
- Bold, distinctive, maximal visual styles and trend lists from the general front-end design sources: the brief here is quiet.
- Tailwind, shadcn and icon-set advice: the app uses MUI and its theme.
- Dashboards of charts by default: a chart of mood can be read as a verdict; it needs a clinical design.

## Sources

Merged from 10 skills in 10 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Rules for all Terapia work are in [`../README.md`](../README.md).
