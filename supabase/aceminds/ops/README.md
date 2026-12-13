# AceMinds operations SQL

Run these in the Supabase **SQL Editor** (project `xflxghjvzciwafxvbcwv`) while signed in as
the project owner. Every script is safe to re-run. Scripts that change data start with a
read-only preview and do their writes inside a transaction — read the preview before you
run the write block.

| Script | When | Changes data? |
|---|---|---|
| `publish-all.sql` | To publish the whole question bank, from every source. Paste and run once; the last result says what went live and what was left out, with the reason. | Yes |
| `qa-fixes.sql` | Once, to tidy import leftovers (misfiled topics, university course codes). | Yes (archives, never deletes) |
| `qa-checks.sql` | After publishing and after any import. PART 1 must return **0 rows**; PART 2 is a clean-up list. | No |
| `exam-availability.sql` | To see which exams are ready and switch them on/off for students. | Yes (one flag) |
| `security-audit.sql` | Before launch and after every migration. | No |

Order for launch: migration `0006` → `qa-fixes.sql` → `publish-all.sql` → `qa-checks.sql`
(PART 1 = 0 rows) → `exam-availability.sql` → `security-audit.sql`.

## What `publish-all.sql` leaves out

Only questions the app cannot use: no question text, not exactly one correct option, an
exact copy of another question (same subject, text and options), or a subject no exam
offers. Everything else goes live, whatever its source and however rough — questions with
missing diagrams or leftover HTML included. `qa-checks.sql` PART 2 lists those for fixing
in the Admin screen.

## Sources

The owner chose on 12 December 2026 to publish material from every source, including
sources with no permission on file. `docs/07-dataset-sources.md` records what is known about
each one. Every source with live questions must be credited on the public `/sources` page.
To withdraw a source after a complaint, use `docs/10-aceminds-operations-runbook.md` §5.
