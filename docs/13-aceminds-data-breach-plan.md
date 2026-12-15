# AceMinds: what to do if personal data is exposed

This is a working plan, not legal advice. Before launch, ask a Nigerian data protection
lawyer to read it together with the Terms and Privacy pages. Two points in particular need
a lawyer's confirmation and are marked **[confirm]**.

## What counts

Any of these is a breach until shown otherwise:

- Someone outside the team read, copied or changed account data (names, emails, exam
  choice, answers, results, payment records).
- A key that opens that data left the team: the Supabase service role key, the database
  password, the Paystack secret key, a backup file, the backup's storage credentials.
- A table was readable without signing in (row-level security off, or a function open to
  visitors that returns personal data).
- A learner saw another learner's data in the app.

AceMinds does not hold card numbers; Paystack does. A Paystack-side incident is theirs to
report, but learners will ask AceMinds, so follow section 4 for the message.

## Who decides

| Role | Who | Does |
|---|---|---|
| Incident lead | The owner (Cyber Elias Academy) | Decides, signs every outside message |
| Technical hand | Whoever has the Supabase and Vercel logins | Contains, collects evidence |
| Legal contact | *name and phone to be filled in before launch* | Advises on notice |

With one person in all three roles, the order below still holds: contain first, then write
things down, then tell people.

## 1. First hour: contain

Do these in order. Each is a dashboard action; none needs a code change.

1. **A leaked key.** Rotate it where it lives, then update it where it is used.
   - Supabase service role or anon key: Supabase → Project Settings → API → roll the key.
     Then update the `cbt` and `paystack` function secrets if they hold a copy, and the
     Vercel variables `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and redeploy.
   - Database password: Supabase → Project Settings → Database → reset. Update the GitHub
     secret the weekly backup uses.
   - Paystack secret key: Paystack dashboard → Settings → API Keys → generate new. Update
     the Supabase function secret `PAYSTACK_SECRET_KEY`.
2. **An open table or function.** Run `supabase/aceminds/ops/launch-check.sql`. Every row
   marked `FIX` under `SEC-` names what is open and the statement that closes it.
3. **An account taken over.** Supabase → Authentication → Users → the user → sign out
   everywhere and send a password reset.
4. **A fault in the app that shows the wrong person's data.** Vercel → Deployments →
   promote the last good deployment (Instant Rollback).
5. If none of that stops it, pause the site: Vercel → Project → Settings → pause. A paused
   site is better than a leaking one.

## 2. First day: find out what happened

Write the answers in a dated note as you go. The note is the record the regulator may ask
for.

- When did it start, when was it found, when was it stopped?
- Which tables and which columns? How many accounts?
- How do we know: which log shows it? Save copies now — free-plan logs are kept only for
  a short time.
  - Supabase → Logs (API, Postgres, Auth, Edge Functions)
  - Vercel → Logs
  - Sentry issues around the time
  - GitHub → repository → Settings → audit and Actions run history
- Was data only readable, or do we have evidence that it was read?
- Is it still possible? Run `launch-check.sql` again and keep the output.

## 3. Telling the regulator

The Nigeria Data Protection Act 2023 requires a controller to tell the Nigeria Data
Protection Commission about a breach that is likely to put people's rights at risk, within
a short fixed time of becoming aware of it. **[confirm]** The figure usually quoted is 72
hours; the repository has not verified it against the Act, and the lawyer should confirm
the deadline, the threshold and the form of the notice.

Until then, work to the stricter reading: prepare the notice on day one and send it inside
72 hours of finding the breach, even if the investigation is not finished. Say what is
known, what is not, and when more will follow. The notice should cover:

- what happened and when;
- the kinds of data and roughly how many people;
- what the likely effects are;
- what has been done to stop it and to limit harm;
- a contact at AceMinds.

## 4. Telling learners

Tell the people affected without delay when the breach is likely to cause them real harm
(a password that could be reused, payment records, anything a fraudster could use).
**[confirm]** the exact threshold with the lawyer.

Send from the support address, in plain words, with no marketing in the message:

> **Subject: A security problem with your AceMinds account**
>
> On [date] we found that [what happened, one sentence]. It affected [what data]. It did
> not affect [what it did not — for example: card details, which AceMinds never holds].
>
> We have [what was done]. We have told the Nigeria Data Protection Commission.
>
> What you should do: [reset your password here: link] [and change it anywhere else you
> use the same one].
>
> We are sorry. If you have questions, reply to this email or write to
> support@aceminds.name.ng.

Do not guess at numbers or causes in the message. If something is not known yet, say so.

## 5. Afterwards

- Write one page: what happened, why the checks did not catch it, what was changed.
- Add a check so it cannot come back silently: a row in `launch-check.sql`, a database
  test in `supabase/aceminds/tests/run.mjs`, or a browser test in `apps/aceminds-web/e2e`.
- If a key leaked through the repository, remove it from history as well as from the
  latest commit, and treat it as leaked forever: rotation is the fix, not deletion.

## Before launch: make this plan usable

- [ ] Fill in the legal contact above.
- [ ] Lawyer confirms the two **[confirm]** points.
- [ ] `support@aceminds.name.ng` receives mail (the learner message comes from it).
- [ ] Try one restore from the weekly backup into a scratch project (see
      [the runbook](10-aceminds-operations-runbook.md)); a backup that has never been
      restored is a hope, not a backup.
- [ ] Turn on two-step sign-in for the Supabase, Vercel, GitHub and Paystack accounts.
