---
name: planning-execution
description: Turn an AceMinds task into ordered, checkable steps, carry them out one at a time, and prove each before moving on. Use for any task with more than one step, and always before saying work is finished.
---

# Planning and carrying out work

## When to use

- A task with several parts or several files.
- Work that needs the owner to do something on live.
- Before any "done".

## Where things are in AceMinds

- Roadmap: `docs/09-aceminds-production-roadmap.md`. Gaps: `docs/11-aceminds-gap-audit.md`.
- Checks: `npm test` and `npm run test:edge` in `supabase/aceminds/tests`; `npx tsc --noEmit -p .` and `npx next build` in `apps/aceminds-web`; CI on the PR.
- The agent can change the repo and open PRs. Only the owner can run SQL on live, deploy functions, set secrets and change Paystack or Supabase settings, unless a connector is on.

## Rules

1. Understand before planning: read the code and the related document; ask only what the repo cannot answer, one question at a time, with options.
2. Write the goal as an outcome a user or the owner can see.
3. Break the work into steps that each leave the repo working. Each step names the files, the change, and the check that proves it.
4. Order by dependency and risk: schema, then function, then client, then screen, then documents. Do the riskiest unknown first.
5. Keep steps small enough to finish and check in one sitting.
6. Say what is out of scope so it is not done by accident.
7. Carry out one step, run its check, read the output, then go on. Do not batch checks to the end.
8. When a step fails, stop and find out why (see `debugging`). Do not push on.
9. When the plan turns out wrong, change the plan openly and say what changed.
10. Evidence before claims. "Done" means the check was run in this session and its output was read. "Should work" is not done.
11. Separate three things in every report: verified, done but not verified, not done.
12. List what the owner must do, in order, with the exact file or setting.
13. No scope creep: note other problems found and leave them for their own task.

## Steps

1. State the goal and what is out.
2. List the steps with files and checks.
3. Do step one; check; continue.
4. Run the full checks at the end.
5. Report: verified, unverified, not done, owner's steps.

## Done means

- Every step's check was run and passed, or is listed as not verified.
- The final report has the three lists.
- The owner's steps are in order and exact.

## Left out on purpose

- Sub-agent orchestration and parallel worktrees: the tasks here are small.
- Plans that spell out every line of code before starting: the plan names files and checks; the code is written against tests.
- Design documents saved for every small change.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
