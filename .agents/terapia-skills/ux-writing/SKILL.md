---
name: ux-writing
description: Write Terapia's buttons, labels, messages and notices so they are plain, kind and true, and never blame or hurry the reader. Use when adding or changing any text a person reads in the interface, including errors, empty states, confirmations and consent wording.
---

# Interface wording

## When to use

- Any new button, label, helper text, error, empty state or dialog.
- Consent, privacy or disclaimer wording.
- A message shown when something goes wrong or is lost.

## Where things are in Terapia

- Wording already in use, which the browser tests rely on: `apps/terapia-web/e2e/tests/app.spec.mjs` and `apps/terapia-web/e2e/tests/public.spec.mjs`. Changing a label means changing its test.
- Site name, tagline, summary: `apps/terapia-web/src/lib/site.ts`.
- Navigation words: Today, Learn, Thoughts, Journal, Mood (`apps/terapia-web/src/components/AppNav.tsx`).
- Lesson and exercise text is governed by `psychoeducation-writing`; public claims by `health-claims-and-terms`.

## Rules

1. Plain words a tired person understands at once. Short sentences. No jargon, no clinical labels, no therapy-speak.
2. Buttons say what happens: "Save check-in", "Delete everything", "Next: the thought". Not "Submit", "OK" or "Continue" alone when the next step can be named.
3. Kind, not cheerful. No exclamation marks, no "Great job!", no "You've got this". Acknowledge without praising or judging.
4. Never blame. An error says what happened, that their work is safe (if it is), and what to do next. "Could not save. Your entry is still here. Try again."
5. Never hurry or guilt. No "don't miss", "only today", "you haven't", "we miss you".
6. Use the person's own word for a feeling. Do not correct it or rename it.
7. Say "you" for the person and "Terapia" for the app. The app is not "I" and not "we"; it is not a companion.
8. Be exact about privacy and limits. "Stays on this device" only where that is true. "Nobody watches this app" on crisis pages.
9. Destructive actions name what will be lost and cannot be undone; the safe choice is the default.
10. Optional means optional: label it, and never nag when it is skipped.
11. One term per thing across the app: thought record, check-in, entry. Do not alternate.
12. Write so it can be translated: whole sentences, no text built by joining pieces, no idioms.

## Steps

1. List every string the change adds or alters.
2. Write each one; read the whole screen aloud in order.
3. Check each against rules 3 to 5 as a person having a hard day.
4. Update the tests that name the old wording.
5. Send consent or safety wording for clinical and legal review.

## Done means

- Every action label names its result.
- No string blames, hurries, praises or diagnoses.
- Tests match the wording.

## Left out on purpose

- Conversion copywriting, headline formulas, urgency and social proof (the marketing sources): the opposite of what is wanted.
- Brand voice frameworks with personality sliders and sample campaigns: a short list of rules is enough.
- AI-text clean-up checklists: write plainly in the first place.
- Long style guides for documentation and commit messages: see the repository's own document rules.

## Sources

Merged from 10 skills in 10 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Rules for all Terapia work are in [`../README.md`](../README.md).
