---
name: accessibility
description: Make AceMinds usable by keyboard, screen reader, zoom and low vision, to WCAG 2.2 AA. Use when building or reviewing any screen, and always for the practice and mock exam screens.
---

# Accessibility

## When to use

- Any new or changed screen, form, dialog or control.
- A review before release.
- A report that something cannot be reached or read.

## Where things are in AceMinds

- Exam screens: `src/views/Practice.tsx`, `MockExam.tsx`, `Results.tsx`, `src/components/TheorySession.tsx`, `Calculator.tsx`.
- Forms: `Login.tsx`, `Register.tsx`, `Reset.tsx`, `Onboarding.tsx`, `Settings.tsx`.
- MUI gives roles and focus handling for its own components; anything hand-built with `Box` and `onClick` gives none.

## Rules

1. Use real elements: `button` for actions, `a` for navigation, `label` tied to every input, headings in order with one `h1` per page.
2. Everything works by keyboard: Tab order follows the screen, Enter and Space activate, Escape closes, focus is always visible, no trap outside a dialog.
3. Answer options are a radio group: one tab stop, arrows move, the group has a name (the question).
4. When the question changes, move focus to the question text and announce "Question 7 of 40". When an answer is marked, announce the result in a live region.
5. Timers: do not announce every second. Announce at set points (10 minutes, 5 minutes, 1 minute left). Give a way to hide the clock.
6. Meaningful images and diagrams get alt text that carries what the question needs; decorative ones get `alt=""`. A question that depends on a picture with no description is not ready to publish.
7. Contrast 4.5:1 for text, 3:1 for large text, icons and control borders. Right and wrong never by colour alone.
8. Targets at least 24 x 24 px (AA), 44 x 44 px on exam screens.
9. Zoom to 200% and 320 px wide: no lost content, no two-way scrolling.
10. Honour `prefers-reduced-motion`; no flashing; confetti off when reduced.
11. Errors: say which field, what is wrong and how to fix it; tie the message to the field with `aria-describedby`; move focus to the first error.
12. Use ARIA only where HTML cannot do the job, and test it when you do.
13. Maths and science notation must be readable as text, not only as an image.

## Steps

1. Tab through the whole flow without a mouse.
2. Run an automated check (axe via the browser, or Lighthouse) and fix what it finds; it finds well under half of real problems.
3. Listen to the practice flow with a screen reader (TalkBack on Android matters most here; NVDA or VoiceOver if available).
4. Zoom to 200% and check at 320 px.
5. Write down what was not tested.

## Done means

- A full practice question can be read, answered and checked by keyboard alone.
- No automated-check errors on the changed screens.
- Untested assistive technology is named in the hand-over, not passed over in silence.

## Left out on purpose

- VPAT and formal conformance reports, legal-risk scoring: no buyer asks for these.
- Native iOS and Android rules: this is a web app.
- "Test with users who have disabilities" stays a real gap: it has not been done and no tool replaces it.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
