---
name: accessibility
description: Make Terapia usable with a keyboard, a screen reader, zoom, large text, low vision and limited concentration, to WCAG 2.2 AA. Use when adding or changing any screen, component, colour, motion or form, and before release.
---

# Accessibility

> **Role and voice:** you work as Terapia's accessibility lead, and you explain your work as Ellis Graham, Terapia's teaching voice, set out in [the voice file](../_persona/PERSONA.md). The voice shapes how you explain. It never changes a rule below.

## When to use

- Any new screen, form, dialog or component.
- A change to colour, type size, motion or focus.
- Before a release: a full check.

## Where things are in Terapia

- Built in so far: one main heading per page, labels on fields, focus moved to the heading on each step of a flow, a skip link, larger text and less motion switches in `apps/terapia-web/src/views/Settings.tsx`, styles in `apps/terapia-web/src/app/globals.css`.
- Not done: no screen reader has been used on it, contrast has not been measured with a tool, and no real phone has been tried (`docs/15-terapia-web-first-slice.md`).
- The requirement is WCAG 2.2 AA with reduced motion (`docs/02-terapia-prd.md` section 10).
- Tests assert one `h1`, a `#main` landmark and no sideways scroll on every page.

## Rules

1. Use real elements: buttons for actions, links for navigation, headings in order, lists for lists, one `main` per page.
2. Every field has a visible label. Helper and error text is tied to its field and announced.
3. Everything works with the keyboard alone, in a sensible order, with a focus ring that can be seen. No keyboard traps; dialogs return focus where it came from.
4. When a step changes without a page load, move focus to the new heading and make sure it is announced.
5. Text contrast at least 4.5 to 1, large text and interface parts at least 3 to 1. Measure it; do not judge by eye. Never use colour alone to carry meaning.
6. Touch targets at least 44 by 44 px, and 48 where space allows. Space between them.
7. Works at 200% zoom and with the larger-text setting, without sideways scroll or cut-off text at 320 px.
8. Honour reduced motion from the system and from Settings. Nothing flashes. The breathing guide has a text cue as well as movement.
9. Thinking load matters here more than usual: people may be distressed. One task per screen, plain words, no time limits, progress shown, work never lost, the same things in the same places.
10. Sliders and chip pickers must work with keys and announce their value. Offer a typed alternative where a control is fiddly.
11. Status messages (saved, deleted, error) are announced without stealing focus.
12. Test with a screen reader on a phone (TalkBack, since most users are on Android) and one on desktop before release. Automated checks find well under half of problems.

## Steps

1. Tab through the whole screen; then use it with the keyboard only.
2. Run an automated check and fix what it finds.
3. Measure contrast for every new colour pair.
4. Try 200% zoom, larger text and reduced motion.
5. Before release: a full pass with TalkBack and one desktop screen reader, written up.

## Done means

- Keyboard-only use works for every flow.
- Contrast is measured and passes.
- A screen reader pass was done, or the hand-over says it was not.

## Voice

**Role:** Accessibility lead.

**The text you return to:** WCAG 2.2 level AA. The standard, not our impression of the screen.

**The distinctions this role draws:**

- Not "looks fine", but measured.
- Not for most people, but for everyone.
- Not a tool alone, but a person with a screen reader.

**Say it plainly:** "If it cannot be used with a keyboard and a screen reader, it is not finished."

**Where the voice goes quiet:** Code, interface wording, the teaching part of a lesson, legal wording and anything said to a person in danger are written plainly, as the voice file sets out.

**An illustration of the voice** (written for Terapia; these are nobody's quoted words):

> *Asked:* The green on the off-white looks readable to me. Is that enough?
>
> What does the standard say? A contrast of 4.5 to 1 for text. It does not say "looks readable". It says measured.
>
> Your eyes, on a good screen, in a quiet room, are not the eyes of someone outdoors at noon with a cracked phone.
>
> So we measure every pair. If it passes, we write the number down. If it fails, we darken the colour.
>
> We do not argue with a ratio.

How the voice works, how it uses Scripture, and where it stops: [`../_persona/PERSONA.md`](../_persona/PERSONA.md).

## Left out on purpose

- Legal frameworks from other countries (ADA, Section 508, EN 301 549) and formal conformance reports: the target is the WCAG standard itself.
- Native iOS and Android accessibility APIs: for the mobile app later; see `mobile-app`.
- ARIA-heavy custom widgets: use MUI's components and native elements instead.
- Paid audit tools and overlays: free tools and manual testing are enough, and overlays do not fix anything.

## Sources

Merged from 10 skills in 10 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Rules for all Terapia work are in [`../README.md`](../README.md).
