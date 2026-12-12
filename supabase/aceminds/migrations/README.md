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

## Applying 0006 to production

1. Run `0006_multi_exam_catalogue.sql`. It does not publish any question and does not switch
   any exam on.
2. Run the three "verify" queries in the comment at the end of the file.
3. Deploy the edge functions **after** the migration — the new `cbt` code expects the UTME
   mock template that 0006 creates:
   `supabase functions deploy cbt` and `supabase functions deploy paystack --no-verify-jwt`.
4. Continue with `../ops/README.md` (clean-up, publishing, switching exams on).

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
