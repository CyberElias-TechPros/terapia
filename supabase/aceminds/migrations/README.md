# AceMinds database migrations

Plain SQL files, applied in number order. Run each one in the Supabase **SQL Editor**
(project `xflxghjvzciwafxvbcwv`) or with `supabase db push`. Every file is written to be safe
to run again.

| File | What it adds |
|---|---|
| `0001_rbac_and_exam_content.sql` | Roles, exam boards/types, subjects, topics, question bank, mock templates, row-level security |
| `0002_users_and_sessions.sql` | Profiles, exam sessions, answers and results |
| `0003_billing.sql` | Plans, subscriptions, payment transactions |
| `0004_signup_bootstrap.sql` | Creates the profile row on sign-up; first account becomes admin |
| `0005_attempt_history_and_reports.sql` | Practice log, question reports |
| `0006_multi_exam_catalogue.sql` | WAEC, NECO and Post-UTME catalogue (28 subjects), `published_question_counts()`, the 180-question UTME mock, tighter function privileges |
| `0007_whole_bank_in_use.sql` | University courses exam (`GST`, `UNC`), theory practice (`theory_attempts`, `theory_daily_limit`), a mock paper for every exam, every exam switched on, one running mock per learner, `published_question_split()`, admin fix queues and one-transaction question save |
| `0008_server_side_picking.sql` | `pick_question_ids()` and `topic_question_counts()`: random picking and per-topic counting done inside the database instead of reading every question id of a subject into the function |
| `0009_answer_key_tools.sql` | For questions without answers: a suggested answer in the admin queue (`question_key_hint`), answers in bulk from a spreadsheet (`admin_set_answer_keys`), options for a question that has none (`admin_set_options`) |
| `0010_schema_catch_up.sql` | `practice_logs.selected_label` and `practice_logs.set_id` — columns the live database has (added by hand) that no migration created. Changes nothing on live; makes a fresh database complete |
| `0011_question_pictures.sql` | Pictures for questions: an order on `question_assets`, the public `question-pictures` storage bucket (admins write, anyone with the link views), and `question_pictures()` for the `cbt` function |
| `0012_public_topic_counts.sql` | `public_topic_counts()`: live questions per topic (counts only, open to everyone), so the public topic pages list only topics that have something to practise |

## Applying 0006–0012 to production

Do not run them one by one. `../ops/go-live.sql` contains all seven, followed by the bank repair
and the publish step, in the only order that works. Do these two things in one sitting:

1. Deploy the edge functions:
   `supabase functions deploy cbt` and `supabase functions deploy paystack --no-verify-jwt`.
2. Run `../ops/go-live.sql` in the SQL Editor straight afterwards, then `../ops/qa-checks.sql`.

Between the two steps the new `cbt` runs on the old database. That state is tested
(`../tests/edge.mjs` runs the function against a database without `go-live.sql`): practice,
the old mock paper and progress work; theory practice and the new papers arrive with step 2. The other order is worse — the
old `cbt` on the new database would hand theory questions to topic practice.

## A fix inside 0005

`practice_logs_user_day_idx` was originally defined on `date_trunc('day', answered_at)`.
Postgres rejects that expression in an index (it depends on the session time zone), so the
statement may have failed when 0005 was first applied. The file now pins the zone to
Africa/Lagos. Check production with:

```sql
select indexname from pg_indexes where indexname = 'practice_logs_user_day_idx';
```

If it returns no row, run the `create index if not exists practice_logs_user_day_idx …`
statement from 0005 on its own. Nothing else in 0005 changed.

## Testing a migration before it touches production

The files run unchanged on a throwaway Postgres. Create the roles `anon`, `authenticated`
and `service_role`, a stub `auth.users` table and `auth.uid()` function, then apply
`0001`–`0005`, `../seed.sql`, and the new file twice (the second run proves it is repeatable).
