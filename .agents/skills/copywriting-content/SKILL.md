---
name: copywriting-content
description: Write AceMinds page and interface text that a 16-year-old on a phone understands at once and that is true. Use for any heading, button, message, error, email, FAQ answer or price text.
---

# Words on the page

## When to use

- New or changed text on any screen or public page.
- An error or limit message.
- A claim about what the product does.

## Where things are in AceMinds

- Public facts: `apps/aceminds-web/src/lib/site.ts`. Landing page: `src/views/Landing.tsx`. Legal text: `src/views/Legal.tsx`.
- Left-over demo text is a known problem in `Practice.tsx` and `MockExam.tsx`.
- Readers: candidates aged about 14 to 20, parents who pay, many reading English as a second language.

## Rules

1. Say the true thing plainly. If it is not on live today, do not write it.
2. Lead with what the reader gets, in their words: "Practise JAMB past questions", not "Unlock your potential".
3. Short words, short sentences, one idea each. Write "you".
4. Be exact where it matters: "20 practice questions a day", "₦1,500 for one month, paid once".
5. Buttons say what happens next: "Start practice", "Pay ₦1,500". No "Submit", no "Click here".
6. An error says what happened, why if known, and what to do. No blame, no codes, no "Oops".
7. A limit message names the limit, when it resets, and the way past it, without pressure.
8. No fake urgency, no invented numbers, no promise of a score or of admission.
9. Use the exam bodies' names as they write them: JAMB, UTME, WAEC, WASSCE, NECO, SSCE, Post-UTME. Do not imply their approval.
10. One term for one thing everywhere: "practice", "mock exam", "theory", "plan".
11. Money and renewal are stated before the pay button: price, period, that it does not renew.
12. Read it aloud. Cut any word that can go.
13. Text that states a fact used in more than one place comes from `site.ts`.

## Steps

1. Write who is reading and what they need to do next.
2. Draft; cut by a third.
3. Check each fact against `site.ts` and live.
4. Read on a 360 px screen.
5. Search the repo for the same phrase elsewhere and keep them in step.

## Done means

- Each claim was checked against the live product.
- No demo or placeholder text remains on the changed screen.
- The same thing is called the same name as elsewhere.

## Left out on purpose

- Testimonials, logos and case studies (most sources ask for these): there are none yet, and none may be made up.
- Long-form sales pages, email drip sequences, ad variants.
- "Risk reversal" offers such as money-back guarantees: only if the owner decides and can honour them.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
