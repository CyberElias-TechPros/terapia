---
name: testing-qa
description: Prove AceMinds changes work with tests that fail first, at the level where the risk is. Use for every code or SQL change, and when asked whether something works.
---

# Testing

## When to use

- Any change to SQL, an edge function or web logic.
- A bug fix (the test comes first).
- Before saying something is done.

## Where things are in AceMinds

- Database and ops scripts: `cd supabase/aceminds/tests && npm test` (`run.mjs`, in-memory Postgres with a live-shaped fixture).
- Edge functions on the real schema: `npm run test:edge` (`edge.mjs`). Type check: `deno check functions/cbt/index.ts functions/paystack/index.ts`.
- Web: `cd apps/aceminds-web && npx tsc --noEmit -p . && npx next build`. Run `git checkout tsconfig.tsbuildinfo` after `tsc`. There is no browser test suite in the repo yet.
- CI runs all of the above on each PR: `.github/workflows/aceminds-ci.yml` (four jobs).
- Live checks the owner runs: `ops/launch-check.sql`, `ops/qa-checks.sql`.

## Rules

1. Red, then green: write the test, watch it fail for the right reason, then write the least code that passes. A test that passes on first run has proven nothing yet.
2. Test behaviour through the public door (the RPC, the function action, the rendered page), not private details.
3. Put the test where the risk is. Limits, marking, access and money are tested at the database and function level, where they are enforced.
4. Use the real schema and real functions. Mock only what is outside the system (Paystack's API).
5. One reason to fail per test; a name that says the rule ("free user is blocked at the 21st practice question").
6. Cover the edges: zero, one, the limit, one past the limit, midnight roll-over, a repeat request, two requests at once, a withdrawn question, an expired plan.
7. A bug fix starts with a test that reproduces the bug.
8. Tests leave nothing behind and do not depend on order.
9. Keep the suite fast enough to run on every change.
10. Type check and build are not tests of behaviour. Say which behaviour was run and which was only compiled.
11. For screens with no automated test, do the walk by hand at phone width and write the steps down so they can be repeated.
12. Never weaken or delete a failing test to get green. If the test is wrong, say why in the PR.
13. Report plainly: what was run, the result, what was not run and why.

## Steps

1. Name the behaviour and its edges.
2. Write the failing test at the right level.
3. Make it pass; run the whole suite for that level.
4. Run the web type check and build if web code changed.
5. State results with numbers (for example "119 pass").

## Done means

- Each new rule has a test that failed before the change.
- The full suite for the touched level passes.
- The hand-over separates tested from not tested.

## Left out on purpose

- Coverage percentage targets: they reward lines, not rules.
- Jest/Vitest/pytest set-ups and Storybook: not in this repo.
- A full Playwright suite: worth adding (it is a known gap), but do not claim it exists.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
