-- ============================================================
-- AceMinds 0010 — columns the live database has that no migration created
--
-- Found by running the `cbt` function against a database built only from these
-- migrations (tests/edge.mjs): practice answers failed to save and the progress page
-- returned an error, because two columns the function uses were added to the live
-- database by hand and never written down. On the live database this changes nothing;
-- on a fresh one it makes the migrations complete.
--
-- Safe to run again.
-- ============================================================

-- The option the learner chose, and the practice set the answer belonged to
-- (review of a finished set, "sets per day" on the progress page).
alter table practice_logs add column if not exists selected_label text;
alter table practice_logs add column if not exists set_id uuid;

create index if not exists practice_logs_set_idx on practice_logs (set_id) where set_id is not null;
