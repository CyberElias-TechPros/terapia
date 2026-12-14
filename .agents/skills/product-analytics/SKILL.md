---
name: product-analytics
description: Measure whether AceMinds works for candidates using PostHog events, without collecting personal data. Use when adding a flow, a button that matters, an experiment, or when asked how the product is doing.
---

# Product measurement

## When to use

- A new flow or a change to sign-up, practice, mock, results or upgrade.
- A question such as "where do users drop off?".
- A proposed A/B test.

## Where things are in AceMinds

- Events: `apps/aceminds-web/src/lib/analytics.ts`. The allowed names are the `AnalyticsEvent` type: `signup`, `onboarding_complete`, `practice_start`, `practice_complete`, `theory_start`, `theory_complete`, `mock_start`, `mock_complete`, `results_view`, `upgrade_view`, `checkout_start`, `pay_success`, `quota_blocked`, `mistakes_view`, `calculator_open`.
- `identify()` takes the account id only. Paths with ids are collapsed (`/results/[id]`).
- Server-side truth (attempts, results, payments) is in the database, not PostHog.

## Rules

1. Start from the decision: what will be done differently when the number moves. No decision, no event.
2. One main measure for the product: candidates who finish a practice set or a mock in a week. Supporting measures: sign-up to first question, return in week two, free limit reached, upgrade started, payment succeeded.
3. Name events as `object_action` in lower case, past or plain tense, and keep the list short. A new name is added to `AnalyticsEvent` or it does not compile.
4. Properties are few and low-cardinality: exam, subject code, mode, plan, count. Never email, name, phone, free text, question text or an answer.
5. Fire the event where the thing truly happens (after the server confirms), once.
6. For money and results, trust the database. PostHog is blocked by many browsers and will under-count.
7. Define each funnel step by an event that exists; check the event arrives before building a chart on it.
8. An experiment needs: a written guess, one main measure, a guard measure that must not get worse, the sample size worked out first, and a fixed end date. Do not stop early because it looks good.
9. With little traffic, do not A/B test. Ship, watch the funnel, and talk to users.
10. Stay under the free event cap: no events on every keystroke or timer tick.
11. Respect the privacy policy: only what it says is collected.
12. Write down what each event means next to the type.

## Steps

1. Write the question and the decision.
2. Check whether an existing event answers it.
3. Add the event name to the type, then the `track()` call.
4. Trigger it locally and see it in PostHog live events (owner's go-ahead needed for live checks).
5. Record the meaning of the event in the code comment.

## Done means

- The event fires once, at the right moment, with no personal data.
- The name is in `AnalyticsEvent`.
- The question it answers is written down.

## Left out on purpose

- Attribution models, ad pixels, GA4 and tag managers: no ads, one tool.
- Statistical test calculators as a habit: traffic is too low for most tests now.
- Revenue dashboards built on client events: use the payment tables.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
