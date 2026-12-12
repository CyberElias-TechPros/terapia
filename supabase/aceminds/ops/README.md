# AceMinds operations SQL

Run these in the Supabase **SQL Editor** (project `xflxghjvzciwafxvbcwv`) while signed in as
the project owner. Every script is safe to re-run. Scripts that change data start with a
read-only preview and do their writes inside a transaction — read the preview before you
run the write block.

| Script | When | Changes data? |
|---|---|---|
| `qa-checks.sql` | Before every publish batch. Every query must return **0 rows**. | No |
| `qa-fixes.sql` | Once, to clean up import leftovers that `qa-checks.sql` reports. | Yes (archives, never deletes) |
| `publish-cleared-sources.sql` | To publish drafts from licence-cleared sources that pass the quality gates. | Yes |
| `exam-availability.sql` | To see which exams are ready and switch them on/off for students. | Yes (one flag) |
| `security-audit.sql` | Before launch and after every migration. | No |

Order for launch: migration `0006` → `qa-fixes.sql` → `qa-checks.sql` (0 rows) →
`publish-cleared-sources.sql` → `exam-availability.sql` → `security-audit.sql`.

The licence status of every source is recorded in `docs/07-dataset-sources.md` (licence
ledger). Only sources marked **Cleared** there may appear in `publish-cleared-sources.sql`.
