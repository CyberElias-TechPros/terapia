---
name: debugging
description: Find the root cause of an AceMinds fault before changing anything. Use for any bug, failed test, failed build, failed deploy or odd behaviour on live.
---

# Debugging

## When to use

- A test, build or deploy fails.
- Live behaves differently from local.
- A fix did not work.

## Where things are in AceMinds

- Web errors: Sentry (browser). Usage: PostHog. Function logs and database logs: Supabase dashboard (owner). Deploys: Vercel.
- Local has no `.env`, so the public catalogue is empty and signed-in flows cannot reach live. Many "bugs" locally are this.
- Live differs from the repo in three ways: SQL not yet run, functions not yet redeployed, secrets not yet set. Check these first.
- Useful scripts: `ops/launch-check.sql`, `ops/qa-checks.sql` (owner runs on live).

## Rules

1. No fix without a cause. Guessing changes hide the fault and add new ones.
2. Read the whole error: message, code, file, line, stack. Most answers are in it.
3. Reproduce it. If it cannot be made to happen on demand, gather more facts before touching code.
4. Ask what changed: the last commits, a dependency, a secret, a setting, the data.
5. Find a working case that is close and list every difference.
6. In a chain (browser, function, database, provider), find the step where right turns to wrong by checking each hand-over.
7. State one cause as a sentence ("X fails because Y") and test it with the smallest change. One change at a time.
8. If it was wrong, undo the change and form a new idea. Do not stack fixes.
9. After three failed fixes, stop and question the design or the assumption; say so to the owner.
10. Turn the reproduction into a test that fails, then fix, then see it pass.
11. Fix the cause where it starts, then add a check at the place it was noticed if that is cheap.
12. Write down cause, fix and proof in the PR.

## Steps

1. Collect the exact error and where it happened.
2. Reproduce or gather facts until you can.
3. Compare with a working case; narrow to one step.
4. State the cause; test it.
5. Write the failing test, fix, re-run everything.

## Done means

- The cause is stated in one sentence and was confirmed, not assumed.
- A test now fails without the fix.
- No unrelated changes ride along.

## Left out on purpose

- Debugger and profiler tool guides for other languages.
- Parallel agent bug hunts: the faults here are small and need one line of thought.
- "Quick fix now, find the cause later": every source warns against it, and so does this one.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
