---
name: ci-cd-deployment
description: Keep AceMinds shippable: GitHub Actions checks, Vercel deploys, edge function deploys and live SQL, all on free tiers. Use when changing a workflow, a deploy step, an environment variable, or when releasing.
---

# Build, checks and deployment

## When to use

- Changing `.github/workflows/**` or adding a check.
- Releasing: what must happen after merge.
- A failed check or deploy.

## Where things are in AceMinds

- Checks: `.github/workflows/aceminds-ci.yml` (web type check and build; edge function type check; edge functions run against the schema; database scripts). Also `db-backup.yml` and `fetch-pdfs.yml`.
- Web deploys: Vercel project `terapia`, production on merge to `main`, domain `aceminds.name.ng`. Preview deploys sit behind a Vercel login.
- Edge functions and live SQL are not deployed by a merge. The owner deploys functions from the Supabase dashboard and runs SQL in the SQL editor.
- Guides: `docs/08-deployment-and-hosting.md`, `docs/10-aceminds-operations-runbook.md`.

## Rules

1. Every PR runs the same checks; `main` only takes green PRs.
2. A release has three parts, in this order: SQL on live (safe to run twice), then edge functions, then the web merge. A web change that needs a new column or action ships after them.
3. State the after-merge steps in the PR. If nothing is needed, say "no steps after merge".
4. Fail fast: cheap checks first (type check), slow ones after.
5. Cache installs keyed on the lockfile; use `npm ci`, never `npm install`, in CI.
6. Give each workflow the least `permissions`; pin third-party actions to a commit; no secrets in logs; no secrets for PRs from forks.
7. Build once per commit and deploy that build; do not rebuild for production with different inputs.
8. Keep a way back: Vercel can promote the previous deploy in one click; SQL fixes are written to be reversible or are backed up first; keep the last good function file.
9. After a deploy, check the live site: home page, one topic page, sign-in, one practice question, `robots.txt`, `sitemap.xml`.
10. Stay inside free limits: GitHub Actions minutes, Vercel Hobby build and bandwidth limits, Supabase free project limits. Scheduled jobs run no more often than needed.
11. Backups: `db-backup.yml` runs on a schedule; a backup that has never been restored is not yet a backup. Test a restore.
12. Do not add a new service to the pipeline when a script in the repo does the job.

## Steps

1. Change the workflow or step.
2. Open a PR; read each job's log, not just the tick.
3. Merge when green.
4. Confirm the Vercel production deploy is READY.
5. Check live; tell the owner the remaining manual steps.

## Done means

- All checks green on the merged commit.
- Live was checked after deploy and the result is stated.
- Manual steps are listed for the owner in order.

## Left out on purpose

- Kubernetes, canary and blue-green rollouts, self-hosted runners, container registries.
- Staging environments with paid add-ons: previews plus the PGlite tests stand in for staging.
- Release trains and semantic-release tooling.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
