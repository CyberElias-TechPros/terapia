---
name: data-quality-content-ops
description: Keep the AceMinds question bank correct: import, check, repair, withdraw and publish questions without breaking live. Use for any import, bulk fix, quality check or change to what counts as a publishable question.
---

# Question bank quality and imports

## When to use

- Importing questions or re-running an import.
- A report that questions are wrong, duplicated, cut off or need a picture.
- Changing the rules for what may be published.

## Where things are in AceMinds

- Import tools: `tools/import-questions.mjs`, `tools/import-aloc.mjs`. Source ledger: `docs/07-dataset-sources.md`.
- Checks and repairs: `supabase/aceminds/ops/qa-checks.sql`, `bank-repair.sql`, `needs-a-picture.sql`, `go-live.sql`, `launch-check.sql`, `fixes/`.
- Tables: `questions`, `question_options`, `question_versions`, `question_sources`, `question_assets`, `question_reports`, `question_reviews`, `topics`.
- User reports arrive through the `cbt` action `report`; admins work them in `src/views/Admin.tsx`.
- Live bank at last count: 21,472 questions in 28 subjects (20,036 objective, 1,436 theory).

## Rules

1. Write the rule before the fix. Each check is a query that returns the bad rows; zero rows means pass.
2. Check six things: complete (stem, options, one right answer, subject, topic), valid (allowed values, 2 to 5 options, answer is one of the options), unique (no repeat of the same stem and options), consistent (topic belongs to the subject, exam type matches the source), accurate (the keyed answer is right), usable (does not need a missing picture, table or passage).
3. Tier the rules: a blocking fault withdraws the question; a warning leaves it live and lists it.
4. Never fix in place without a trace. Record the old value in `question_versions` or `audit_logs`, the rule that fired, and the script name.
5. Withdraw, do not delete. A withdrawn question keeps users' history intact and can come back when fixed.
6. Fixes run as scripts that are safe to run twice, print counts before and after, and stop if the count is far from expected.
7. Profile first: counts by subject, exam and status, share of nulls, longest and shortest stems. Surprises here are the real bugs.
8. Accuracy cannot be proven by a query. Sample by subject, have a person check, and record the sample size and error rate. Use user reports as the second signal.
9. Every question keeps its source and licence. No source, no publish.
10. Imports are staged: load to a holding state, run checks, publish only what passes. Re-running an import must not make duplicates.
11. Text hygiene on import: one encoding (UTF-8), no stray marks from PDF extraction, maths and units preserved, "[N marks]" kept out of stems.
12. After any bulk change, re-run `launch-check.sql` and compare totals with the public counts.

## Steps

1. Count and profile the rows in scope.
2. Write the check query; read a sample of what it catches and what it misses.
3. Write the repair or withdrawal script with before and after counts.
4. Test on the fixture: `cd supabase/aceminds/tests && npm test`.
5. Hand the owner the script, the expected output, and the follow-up check.

## Done means

- The script ran twice on the test database with the same end state.
- A sample of the caught rows was read by eye.
- Totals before and after are stated.

## Left out on purpose

- Great Expectations, dbt tests, warehouse freshness SLAs and anomaly baselines: this is one Postgres database, changed by hand-run scripts.
- Statistical outlier handling and imputation: a question is right or it is withdrawn.
- Dashboards and scorecards for stakeholders.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
