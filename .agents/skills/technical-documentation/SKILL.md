---
name: technical-documentation
description: Keep AceMinds documents true and short so the owner and the next agent can act on them. Use when behaviour, a command, a limit, a file path or an operating step changes, and when a decision is made that should not be re-argued.
---

# Project documents

## When to use

- A change makes a document wrong.
- A new operating step for the owner.
- A decision with a trade-off.

## Where things are in AceMinds

- Documents: `docs/` (numbered `00` to `12`) and `docs/README.md`; `supabase/README.md`; `supabase/aceminds/ops/README.md`; `supabase/aceminds/migrations/README.md`.
- Owner's steps: `docs/10-aceminds-operations-runbook.md`. What is missing: `docs/11-aceminds-gap-audit.md`.
- Known stale spot: the "Live deployment" table in `supabase/README.md`.

## Rules

1. Wrong documents are worse than none. Update or delete in the same PR as the change.
2. Write for a named reader. The runbook is for the owner, who is not a programmer: plain steps, what to click, what they should see.
3. Lead with what to do. Reasons come after.
4. One fact, one place. Link to it; do not copy it. Numbers that change (counts, line totals) are not written into documents unless a script keeps them right.
5. Every command is copy-ready and was run. Say where to run it and what output means success.
6. Steps are numbered, one action each, with the expected result.
7. Record decisions briefly: the situation, the choice, what was given up, the date. Do not edit old decisions; add a new one that replaces it.
8. Comments in code explain why, not what. Remove comments that restate the code.
9. Mark what is not done as plainly as what is.
10. Use the same name for the same thing as the app and the code.
11. Short sentences, no filler, no praise words.
12. Date anything that can go out of date.

## Steps

1. List the documents that mention what changed (`grep -rn` in `docs/` and the READMEs).
2. Fix each or delete the stale part.
3. Run every command you wrote.
4. Read it as the named reader would.
5. Link the document from `docs/README.md` if it is new.

## Done means

- No document contradicts the code on the changed point.
- Commands were run, not assumed.
- New documents are linked from the index.

## Left out on purpose

- API reference sites, OpenAPI, SDK guides and developer portals: there are no outside developers.
- Docs-as-product tooling (Docusaurus, versioned docs).
- Auto-generated summaries of code that add no knowledge.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
