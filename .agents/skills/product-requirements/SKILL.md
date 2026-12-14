---
name: product-requirements
description: Turn a request into a short requirement with user stories and testable acceptance criteria before any AceMinds code is written. Use when a feature, flow or rule is new, vague, or touches plans, limits, exams or payments.
---

# Product requirements

## When to use

- A request names an outcome but not the behaviour ("make mocks better").
- A change touches who can do what: plan limits, exam types, admin tools, payments.
- Two documents disagree about how something should work.

## Where things are in AceMinds

- Product intent: `docs/01-aceminds-prd.md`. Order of work: `docs/09-aceminds-production-roadmap.md`. Known gaps: `docs/11-aceminds-gap-audit.md`.
- Public facts (plans, prices, limits, FAQ answers) live in one file: `apps/aceminds-web/src/lib/site.ts`. A requirement that changes a fact changes that file.
- Limits are enforced in the `cbt` edge function, not in the browser: `supabase/aceminds/functions/cbt/index.ts`.
- Users: a secondary-school candidate on a low-cost Android phone with paid-by-the-megabyte data; a parent who pays; an admin who fixes questions.

## Rules

1. Write the problem first: who has it, what they do today, what shows it is real. No solution yet.
2. One requirement, one page. Sections: problem, who it is for, what is in, what is out, user stories, acceptance criteria, how success is measured, open questions.
3. Write each story as "As a <candidate / parent / admin>, I want <action>, so that <result>". If the result is missing, the story is not ready.
4. Write acceptance criteria as Given / When / Then with real values ("Given a Free user who has answered 20 practice questions today, when they start another, then they see the upgrade prompt and no question is served").
5. State what is out of scope in the same document. Unstated scope gets built by accident.
6. Name one measure of success that the app can already record (see `product-analytics`). If it cannot be recorded, say so.
7. Ask before guessing when the answer changes the build: one question at a time, with options. Do not ask what the repo already answers.
8. List assumptions and unknowns apart from facts. Mark each fact with where it was checked.
9. Every requirement must pass the zero-cost test: it runs on the free tiers already in use, or it is not built yet.

## Steps

1. Read the request and the related parts of the PRD and the gap audit.
2. Check current behaviour in code, not in documents.
3. Draft the page; mark every guess.
4. Resolve the guesses that change the design; park the rest under open questions.
5. Hand the acceptance criteria to `planning-execution` and `testing-qa`.

## Done means

- Each acceptance criterion can be checked by a test or a named manual step.
- Out-of-scope list exists.
- Nothing in the requirement contradicts `site.ts`, or the change to `site.ts` is part of the work.

## Left out on purpose

- Stakeholder sign-off tables, RACI charts and release timelines (several sources): AceMinds has one owner.
- OKR cascades and market sizing: decisions here are made on live usage, and there is little of it yet.
- Long PRD templates with 15+ sections: the short page gets read; the long one does not.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
