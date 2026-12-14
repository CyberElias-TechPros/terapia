# 10 — AceMinds operations runbook

How to put AceMinds live and keep it running. Written for the owner; no coding needed, only
the Supabase, Vercel, Paystack and GitHub dashboards.

Promises this runbook exists to keep (they are in the Terms and Privacy Policy):

| Promise | Deadline |
|---|---|
| Reply to a refund request made within 7 days of payment | 2 working days |
| Act on a data-copy or account-deletion request | 30 days |
| Act on a rights-holder takedown request | 2 working days |

---

## 1. Go-live checklist (in this order)

1. **Edge functions first.** Deploy the code in `supabase/aceminds/functions`:
   `supabase functions deploy cbt --project-ref xflxghjvzciwafxvbcwv` and
   `supabase functions deploy paystack --project-ref xflxghjvzciwafxvbcwv --no-verify-jwt`.
   Do this and step 2 in one sitting. In between, practice works and a mock may answer "no
   mock paper yet". The other order is worse: the old `cbt` on the new database would hand
   theory questions to topic practice.
2. **Database and content, one file.** Supabase → SQL Editor → paste the whole of
   `supabase/aceminds/ops/go-live.sql` → Run. It applies migrations `0006`–`0010`, repairs
   the bank, publishes every question that has text and switches every exam on
   (`supabase/aceminds/ops/README.md` says what each part does). The last result shows what is
   live. It is safe to run again. Then check the 0005 index
   (`supabase/aceminds/migrations/README.md`).
3. **Check.** Run `supabase/aceminds/ops/launch-check.sql`: one result grid, no line may say
   `FIX`. It holds PART 1 of `qa-checks.sql` and the security audit in a single query,
   because the SQL Editor shows only the last result of a file. For the detail, run the
   queries of `supabase/aceminds/ops/qa-checks.sql` one at a time: PART 1 must return 0 rows. PART 2 is
   the work list that Admin → **Bank health** also shows (questions that need an answer, a
   marking guide or an explanation). Then run `ops/security-audit.sql`, and
   `ops/needs-a-picture.sql` to withdraw questions that point at a picture, a specimen or a
   passage that is not on file.
4. **Sign-in links.** Supabase → Authentication → URL Configuration: Site URL
   `https://aceminds.name.ng`; Redirect URLs `https://aceminds.name.ng/**`. Until this is
   done, password-reset emails send people to `localhost`.
5. **Email.** Create `support@aceminds.name.ng` (a forwarder to your own inbox is enough) and
   send it a test message. Supabase's built-in email sender is limited to a few messages an
   hour; add custom SMTP (Resend, Brevo or Zoho) under Authentication → SMTP before you
   advertise.
6. **Payments.** Supabase → Edge Functions → Secrets: `PAYSTACK_SECRET_KEY` (start with the
   `sk_test_…` key) and `SITE_URL=https://aceminds.name.ng`. Paystack → Settings → API Keys &
   Webhooks → Webhook URL `https://xflxghjvzciwafxvbcwv.supabase.co/functions/v1/paystack`.
   Rehearse with a Paystack test card (§2), then swap in `sk_live_…`.
7. **Website.** Merging to `main` deploys to Vercel. The Supabase variables are already set
   on the Vercel project; they only take effect on a deployment made after they were added.
8. **Security check.** Run `supabase/aceminds/ops/security-audit.sql`; compare with the
   expected results written at the top of each query.
9. **Backups.** Add the two GitHub secrets named in `.github/workflows/db-backup.yml`, then
   run the workflow once by hand (Actions → db-backup → Run workflow).
10. **Monitoring (optional, free tiers).** Add `NEXT_PUBLIC_SENTRY_DSN` and
    `NEXT_PUBLIC_POSTHOG_KEY` to Vercel and redeploy. Add an uptime check on
    `https://aceminds.name.ng` (UptimeRobot, 5-minute interval).

## 2. Payment rehearsal (test keys)

1. Sign in as an ordinary student → Upgrade → choose Basic.
2. Pay with a Paystack test card. You return to `/upgrade?ref=am_…`, which shows
   "Confirming your payment" and then the new plan, normally within 10 seconds.
3. Check the record:

```sql
select reference, status, amount_kobo, currency, verified_at
from payment_transactions order by created_at desc limit 5;

select user_id, status, current_period_end
from subscriptions order by current_period_end desc limit 5;
```

Expect `status = 'success'`, `amount_kobo = 150000`, and a period end 30 days ahead. Close
the tab before returning from Paystack and repeat: the webhook alone must activate the plan.

Plans are one-off payments. Nothing renews automatically; a student who pays again before
the end date has the new period added to the end of the current one.

## 3. Refunds

1. Find the payment by the student's email:

```sql
select t.id, t.reference, t.status, t.amount_kobo, t.created_at, t.user_id
from payment_transactions t
join auth.users u on u.id = t.user_id
where u.email = 'student@example.com'
order by t.created_at desc;
```

2. Paystack dashboard → Transactions → search the `reference` → **Refund** (full amount).
3. Record it and end the plan (replace both values):

```sql
begin;
update payment_transactions set status = 'refunded' where reference = 'am_xxxxxxxxxxxxxxxxxxxx';
update subscriptions
   set status = 'cancelled', current_period_end = now()
 where user_id = '00000000-0000-0000-0000-000000000000' and status = 'active';
commit;
```

4. Reply to the student. Paystack refunds reach the bank in up to 10 working days — say so.

## 4. Data requests (NDPA)

Only act on a request sent from the account's own email address.

**Copy of data** — run each query with the user's id and send the results as CSV
(SQL Editor → Export):

```sql
select * from profiles where id = '<user id>';
select * from exam_sessions where user_id = '<user id>';
select * from exam_results where user_id = '<user id>';
select * from practice_logs where user_id = '<user id>';
select reference, status, amount_kobo, currency, created_at from payment_transactions where user_id = '<user id>';
```

**Deletion** — Supabase → Authentication → Users → find the email → Delete user. The
profile, study history and subscription go with the account. Payment records stay, with
the link to the person removed, because financial-records rules require them for about six
years (the Privacy Policy says so). This behaviour comes from migration 0006 — do not
delete an account before 0006 has been applied. Confirm to the user by email when done.

## 5. Content takedowns and corrections

- A student report (Admin → Reports): fix or archive the question, then mark the report resolved.
- A rights-holder request: withdraw first, investigate second.

```sql
-- one question
update questions set status = 'archived', updated_at = now() where bank_code = '<bank code>';

-- everything from one source (QA-6 in ops/qa-checks.sql lists the exact source names)
update questions q set status = 'archived', updated_at = now()
where q.status = 'published'
  and exists (select 1 from question_sources s where s.question_id = q.id and s.source ilike '%<source>%');
```

Use `archived`, not `draft`: `publish-all.sql` and `bank-repair.sql` never bring back a question
that was archived with a `reject` review, so a
withdrawn source stays withdrawn if the script is run again.

Then update the source ledger in `docs/07-dataset-sources.md` and the `/sources` page.

Material from most sources is published without permission on file (ledger in `docs/07`),
so treat every rights-holder message as urgent: withdraw within 2 working days, reply to
confirm, and keep the correspondence.

## 6. Restoring a backup

1. GitHub → Actions → db-backup → pick a run → download the artifact and unzip it.
2. Decrypt: `gpg --decrypt aceminds-YYYYMMDD-HHMM.sql.gz.gpg | gunzip > restore.sql`
   (it asks for `BACKUP_PASSPHRASE`).
3. Restore into a **new** Supabase project first (`psql "<new project URL>" -f restore.sql`),
   check it, and only then point the app at it. Never restore over the live database
   without a fresh dump of its current state.

Artifacts are kept for 90 days. Do a test restore once before launch — a backup that has
never been restored is not yet a backup.

## 7. Weekly routine (15 minutes)

1. Support inbox — anything unanswered; refund and data requests against the deadlines above.
2. Admin → Reports — open question reports.
3. Sentry — new errors. PostHog — sign-up → first practice → upgrade funnel.
4. `select status, count(*) from payment_transactions where created_at > now() - interval '7 days' group by 1;`
   — any `pending` older than an hour or any `failed` with reason `amount_mismatch` needs a look.
5. GitHub → Actions — last `db-backup` run is green.
