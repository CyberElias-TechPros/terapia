---
name: postgres-supabase-database
description: Change the AceMinds schema, policies, functions and data safely. Use for any SQL: migrations, RLS, RPCs, ops scripts and fixes run on the live database.
---

# Postgres and Supabase database

## When to use

- A new table, column, index, policy or function.
- A slow query.
- A data fix on live.

## Where things are in AceMinds

- Migrations in order: `supabase/aceminds/migrations/` (`0001` to `0010`). Never edit an applied one; add the next number.
- Ops scripts the owner runs in the Supabase SQL editor: `supabase/aceminds/ops/` (`go-live.sql`, `launch-check.sql`, `qa-checks.sql`, `security-audit.sql`, `bank-repair.sql`, `needs-a-picture.sql`, `fixes/`).
- `ops/go-live.sql` is generated: edit the builder, run `node tools/build-go-live.mjs`, then `--check`.
- Tests: `cd supabase/aceminds/tests && npm test` runs every script on an in-memory Postgres (PGlite) with a live-shaped fixture.
- Design notes: `docs/04-database-design.md`. Main tables: `questions`, `question_options`, `question_versions`, `topics`, `subjects`, `exam_types`, `exam_sessions`, `session_questions`, `responses`, `exam_results`, `practice_logs`, `theory_attempts`, `subscriptions`, `payment_transactions`, `profiles`, `user_roles`, `audit_logs`.

## Rules

1. Row-level security on every table in an exposed schema, with a policy for each operation that is allowed. A table with RLS on and no policy is closed; a table with RLS off is open to anyone with the public key.
2. The public key may read only `exam_types`, `subjects`, `topics` and the count RPCs. Question text, options and answers are never readable by `anon`.
3. Write policies with `(select auth.uid())` so the value is computed once, and index the columns policies filter on.
4. `security definer` functions set `search_path` and check the caller themselves. Revoke `execute` from `public` and grant it by name.
5. Index every foreign key and every column used to filter or sort at scale. Look at the plan (`explain analyze`) before adding an index, not after.
6. Scripts run on live must be safe to run twice: `if not exists`, `on conflict`, guarded updates. They report what they changed.
7. Wrap a data fix in a transaction, print counts before and after, and stop with an error if the count is not what was expected.
8. Add a column as nullable or with a default; fill it in batches; add the constraint last. No long lock on `questions`.
9. Never delete questions or attempts to fix data. Withdraw (`status`) and keep history in `question_versions` and `audit_logs`.
10. Keep answer picking and marking in the database or the edge function, never in a query the browser can shape.
11. Use `timestamptz`, `text` over `varchar(n)`, `bigint`/`uuid` keys, and constraints for rules that must always hold.
12. The free plan has a 500 MB database and pauses a project that sits unused: keep large files out of tables and note size in `launch-check.sql`.

## Steps

1. Write the migration or script.
2. Add or extend a test in `tests/run.mjs` that fails without it.
3. Run `npm test` in `supabase/aceminds/tests`; for edge behaviour run `npm run test:edge`.
4. Run `ops/security-audit.sql` logic in the test database if policies changed.
5. Give the owner the exact file to run on live and what output to expect. The agent has no write access to live.

## Done means

- `npm test` passes and covers the change.
- The script is safe to run twice, and that was tested.
- No new object is readable by `anon` unless it was meant to be.

## Left out on purpose

- PgBouncer tuning, replication, partitioning and read replicas: not needed at this size and not on the free plan.
- Great Expectations/dbt, Neon branching, and ORM advice: not this stack.
- Multi-tenant RLS patterns: AceMinds has one tenant; policies are per user and per role.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
