---
name: ux-ui-design
description: Design AceMinds screens that a candidate can use one-handed on a small phone, in the existing MUI theme. Use when adding or changing a screen, a state (loading, empty, error, locked) or a flow.
---

# Screen and interaction design

## When to use

- A new screen or a new state on an existing screen.
- A flow has more than one step (sign-up, start a mock, pay).
- Something looks off on a 360 px wide screen.

## Where things are in AceMinds

- Theme and tokens: `apps/aceminds-web/src/theme.ts`. Use theme colours, spacing and type; do not hard-code hex values.
- Components are MUI 5 with Emotion. No Tailwind. No pasted design-tool markup.
- App frame and navigation: `src/components/Shell.tsx`. Screens: `src/views/*.tsx`. Public pages: `src/app/**/page.tsx`.
- Design notes: `docs/06-design-and-ux.md`.
- Out of scope by decision: pacing aids and an exam-date countdown.

## Rules

1. Design for 360 x 640 first, then widen. Most candidates are on phones.
2. Every screen has five states, each designed: loading, empty, error, partial, full. Add a sixth here: locked by plan or daily limit.
3. One main action per screen, in thumb reach, at least 44 x 44 px. Secondary actions look secondary.
4. Text contrast at least 4.5:1; large text and controls 3:1. Body line height about 1.5; lines no longer than about 70 characters.
5. Never use colour alone to show right and wrong. Add an icon and a word.
6. Disable a button while its request runs and show progress on the button. A candidate on a slow line will tap twice.
7. Say what happened and what to do next in every error. No raw error codes.
8. Keep an exam screen calm: no motion, no confetti, no promotion while a timed paper is open. Respect `prefers-reduced-motion` everywhere.
9. Use skeletons for content that is coming; keep layout from jumping when it arrives.
10. Show what is saved. In a mock, the candidate must be able to see that an answer was recorded and that the paper can be resumed.
11. Reuse before inventing: a new pattern needs a reason the existing one fails.
12. Have a clear look and keep it the same across screens; do not add a second visual style.

## Steps

1. Write the user's goal and the one main action.
2. List the states the screen can be in, including locked and offline.
3. Build with theme tokens and existing components.
4. Check at 360, 768 and 1280 px wide with the dev server (`npm run dev` in `apps/aceminds-web`).
5. Run `accessibility` checks.

## Done means

- All six states exist and were looked at, not assumed.
- No horizontal scroll at 360 px.
- No new colour, font or spacing value outside `theme.ts`.

## Left out on purpose

- "Unforgettable", asymmetric, grid-breaking layouts (the `frontend-design` family): fine for a showcase, wrong for an exam tool.
- Style catalogues with dozens of palettes and font pairings: the theme is already chosen.
- Tailwind and shadcn instructions: not this stack.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
