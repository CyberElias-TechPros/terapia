---
name: code-review
description: Review an AceMinds change for correctness, safety and fit before it merges, and prepare your own change so it is easy to review. Use on every PR, including your own.
---

# Code review

## When to use

- Before opening a PR (review your own diff).
- When asked to review a PR or a diff.
- After review comments arrive.

## Where things are in AceMinds

- PRs go to `main` on `CyberElias-TechPros/terapia`; CI must pass (`gh pr checks <n>`).
- Merging deploys the web app to Vercel. It does not deploy edge functions and does not run SQL on live.
- High-risk areas: `supabase/aceminds/functions/**`, `migrations/**`, `ops/**`, `src/lib/site.ts`, `src/lib/publicCatalog.ts`, `.github/workflows/**`.

## Rules

1. Read the requirement first, then the diff. A clean diff that solves the wrong problem fails review.
2. Check in this order: does it do what was asked; is it correct at the edges; is it safe; is it tested; is it simple; does it read well.
3. Edges to ask about every time: empty, null, the limit, a repeat, two at once, slow network, signed-out, wrong plan.
4. Look at what the diff does not show: callers of a changed function, the web message for a new error code, the migration for a new column, the docs that state the old behaviour.
5. Money, access and answers are checked on the server. Flag any trust in the client.
6. No secrets, debug output, commented-out code or dead exports.
7. Small PRs. One purpose each. A refactor travels apart from a behaviour change.
8. Rank comments: must fix, should fix, idea. Do not block on taste.
9. Say why and offer the fix. Comment on the code, not the author.
10. Do not approve what you did not read. Say which files you did not review.
11. When receiving review: check each point against the code before agreeing or pushing back; fix one at a time and re-run tests.
12. The PR text says what changed, why, how it was tested, what was not tested, and what the owner must do after merge (redeploy a function, run a script).

## Steps

1. Read the task and the PR text.
2. Run the tests locally if the change is risky.
3. Read the diff in dependency order: schema, function, client, screen, docs.
4. Write ranked comments.
5. Re-check after changes; confirm CI.

## Done means

- Every must-fix is fixed or accepted by the owner in writing.
- CI is green on the final commit.
- After-merge steps are in the PR text.

## Left out on purpose

- Multi-reviewer agent swarms and persona panels: one careful pass in the order above is enough here.
- Style rules a formatter should own.
- Team process (review SLAs, reviewer rotation): one-owner project.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
