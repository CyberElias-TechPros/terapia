---
name: growth-pricing-launch
description: Decide what AceMinds charges, how the free plan leads to paid, and how to launch and grow with no ad budget. Use when changing a price, a limit, the upgrade flow, the launch plan or a growth idea.
---

# Pricing, launch and growth

## When to use

- Changing a plan, a price or a free limit.
- Planning the launch or a push before an exam season.
- A growth idea needs judging.

## Where things are in AceMinds

- Plans and limits: `PLANS` in `apps/aceminds-web/src/lib/site.ts`, enforced in `supabase/aceminds/functions/cbt/index.ts`, stored in `plans`.
- Today: Free (20 practice and 10 theory questions and 1 mock a day); Basic ₦1,500 for a month; Premium ₦10,000 for a year. One-off payments.
- Upgrade screen: `src/views/Upgrade.tsx`. Limit event: `quota_blocked`.
- Seasons: JAMB UTME, WAEC and NECO sittings and Post-UTME screening drive demand in waves.

## Rules

1. Price on what the candidate values and can count: questions a day, mocks, weak-topic analysis. The limit that separates free from paid should be the one a serious candidate hits.
2. The free plan must be good enough to prove the product and to be recommended; it is the main way new users arrive.
3. Three choices at most, with one marked as the usual pick. Show the per-month cost of the yearly plan honestly.
4. Check what people will pay by asking and by watching: who hits the limit, who opens the upgrade page, who starts checkout, who pays. Change one thing at a time.
5. Who pays is often a parent, and often by transfer or USSD, not card. The pay flow and the words must work for them.
6. Raise prices rarely, announce first, and keep what existing buyers paid for.
7. Do not launch before the core journey is proven on live: sign-up email arrives, a question is served, a mock is submitted, a payment unlocks access, support email answers.
8. Launch in steps: a small group first (one school, one tutorial centre, one WhatsApp group), fix what they find, then widen.
9. Free channels that fit: search pages for each exam and subject, WhatsApp and Telegram study groups, teachers and tutorial centres, a share link on results, exam-season timing.
10. A referral or share feature gives the sharer something real (extra questions, a free mock) and is hard to abuse.
11. Ask for a share at a good moment (after a good result), never during an exam.
12. Measure each push by sign-ups that reach a first question, not by visits.
13. No claim of pass rates or official approval; no fake scarcity.

## Steps

1. Write the goal and the one number that shows it.
2. Check the current funnel in PostHog and the database.
3. Choose one change; say what result would make you keep it.
4. Make the change in `site.ts`, the function and the `plans` row together.
5. Review after a fixed period.

## Done means

- Price, limit and copy agree in `site.ts`, the function and the database.
- The measure and the review date are written down.
- Nothing promised that live does not do.

## Left out on purpose

- Sales-led motions, enterprise tiers, seat pricing, ARPU benchmarks for SaaS.
- Paid ads, influencer budgets and Product Hunt-style launch days.
- Price-sensitivity surveys at scale: too few users yet; use the funnel.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
