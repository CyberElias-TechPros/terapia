# AceMinds gap audit — December 2026

A walk through AceMinds as each kind of user, with every gap found and what was done about
it. "Fixed" means the code is in this repository; the last section lists what still needs
the owner, because the fix lives in the hosted database, the deployed functions or a
third-party dashboard.

## How it was checked

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` (web app) | clean |
| `npx next build` with no Supabase variables (demo mode) | 25 of 25 pages |
| `deno check` on `cbt` and `paystack` | clean |
| Headless browser walk-through in demo mode, phone and desktop widths | no page or console errors |

The browser walk-through covered: page guard, register, duplicate register, onboarding,
dashboard, practice (deep link, keyboard, check, end early), mock (start, answer, leave,
resume, submit), results, progress, upgrade, settings (edit setup, cancel, delete account),
sign out, sign in with a return page, wrong password, two accounts in one browser.

**Not checked against a live system:** the production database, the deployed edge functions,
a real Paystack payment, email delivery, and signed-in flows on the live site.

**Since 13 December 2026 the edge functions are run, not only type-checked.**
`supabase/aceminds/tests/edge.mjs` starts the real `cbt` and `paystack` functions in Deno
against a database built from the migrations, with small stand-ins for Supabase's REST and
Auth services and for Paystack, and walks through practice, theory, mock exams, daily limits,
payments (webhook, return from checkout, wrong amount, forged or repeated webhook, Paystack
down), account export and account deletion — once on the database as it is live today and
once after `go-live.sql`. It runs in CI (`functions-run`). It is a rehearsal, not production:
the stand-ins are ours, so a real payment and a real sign-in still have to be done once.

What that first run found, now fixed:

- **Two columns existed only on the live database.** `practice_logs.selected_label` and
  `set_id` were added by hand at some point; no migration created them. A database rebuilt
  from this repository would have saved no practice answers and returned an error on the
  progress page. Migration `0010` adds them (no change on live).
- **The answers to an open mock exam could be read.** A mock paper names its questions by
  bank code, and practice-check and theory-reveal both return the answer for a bank code.
  Anyone with the browser's developer tools open could have looked up every answer during
  the exam. Both now refuse a question that is in the caller's open mock.
- Revealing the same theory question twice in a day was stored as two attempts and counted
  twice on the progress page. It is now one attempt.

## Visitor

- The landing page offered "Start free" and "Log in" to someone already signed in. It now
  offers "Continue to my dashboard".
- Opening a private page while signed out went to `/login` and forgot the page. Sign-in now
  returns there (`?next=`, same-site paths only).

## New student

- A duplicate sign-up was told "we sent a link" when no email is sent. It now says the
  account exists and offers "Log in".
- After sign-up with email confirmation there was no way to resend the link. Added, on the
  "Check your email" screen and on the login page.
- There was no "Forgot password?" link on the login page, and the reset page could not
  handle an expired link. `/reset` now covers: request, sent, set a new password, expired
  link, already signed in.
- Supabase error text was shown raw. Auth errors now have plain messages.
- A failed profile load looked like "not signed in". There is now a "couldn't load your
  account" screen with Try again and Sign out.

## Returning student

- **Mock answers could be lost.** A failed autosave was only logged to the console. Each
  answer is now queued on the device until the server confirms it, retried in the
  background and when the connection returns, and sent before the paper is marked. The top
  bar shows "All answers saved" or how many are waiting.
- **A 180-question mock could be marked 0.** Reading the answers used one lookup with 180
  ids, which overflows the request URL; the failure was ignored and every answer read as
  blank. Lookups now run in batches and every read and write in marking is checked.
- **Only the first 1,000 questions were ever used.** The database returns at most 1,000
  rows per request. Question picking for mocks and practice, topic counts and progress
  totals now read every page.
- "Start new mock" silently reopened a mock that was still running. The screen now shows
  "Resume mock" with the time left, and "End it now and see my score".
- A mock that ran out of time while the student was away stayed "in progress". It is now
  marked when they return and the result is offered.
- Auto-submit at 0:00 was tried once. It now retries until the paper is marked.
- An answer sent in the last second could arrive late and be dropped. There is a 20-second
  grace period for answers already on their way.
- Results on another device showed no subject breakdown and "Result not found" for any
  network error. The breakdown now comes from the server, network errors offer "Try again",
  and the review shows the student's own pick, every question on request, and a choice of
  reasons when reporting a question.
- A full four-paper UTME mock now shows an estimated score out of 400 beside the target.
- Practice: a failed check showed nothing; there was no way to leave a set; the daily
  allowance read "Unlimited" before it loaded; options could not be used from the keyboard;
  going back over a miss used the allowance twice. All fixed. The allowance is now also
  enforced when an answer is checked, not only when a set is handed out.
- Dashboard: the target ring was hard-coded to 400 and unreadable on the dark banner; a
  failed load was silent; one busy day stretched the weekly chart off the card. Fixed, and
  a mock in progress is now shown at the top.
- Two accounts in one browser shared results and an in-progress mock. Device data is now
  kept per account.
- Changing exam or subjects from Settings had no way back. Added "Cancel".

## Paying student

- A Premium student could buy Basic, which would have run alongside and added nothing. The
  page now marks it "Included in your plan" and the server refuses the checkout.
- The Free card called checkout for a paid student. It is now never a button.
- If the plans or the student's own plan failed to load, the page was blank or sold
  blindly. It now says so, offers "Try again", and pauses buying until the plan is known.
- On return from Paystack the page said "You're on Basic/Premium" from hard-coded names and
  swallowed errors. It now names the real plan and end date, and has separate messages for
  failed, not matched, not switched on, and "could not reach the server" — each with the
  payment reference to quote to support. The reference is removed from the address bar.
- Webhook: if Paystack could not answer the verification call, the payment was marked
  failed and the event acknowledged, so it was never sent again. The function now answers
  503 and Paystack retries.
- If the `SITE_URL` secret was not set, a buyer was sent back to localhost after paying. The
  function now falls back to the live site.

## Account and privacy

- Export and deletion were `mailto:` links. Settings now has "Download my data" (one JSON
  file) and "Delete my account" (type the email to confirm). Admin accounts cannot delete
  themselves. The Privacy Policy text was updated to match.
- Change password had no busy state and its message appeared at the top of the page, out of
  view. Each card now reports beside its own button. The account email is shown.

## Admin

- The admin page had no link in the app. Admins now see "Question review (admin)" in the
  account menu.
- A failed access check looked like "not an admin". It now offers "Try again".
- Questions could not be edited, so a reported typo or wrong answer could only be archived.
  Added "Edit question": wording, options, the correct answer, the explanation.
- Errors appeared in a green "success" toast, and resolving a report ignored failures.
  Fixed; "Publish this page" now asks first.

## Added from the design review (13 December 2026)

Taken from the Stitch designs in `terapia/` (the screens are a visual reference, not a
specification: their prices, free allowance and several features do not match the product).

- **Mistakes.** A question answered wrongly in practice or in a marked mock stays on the
  student's list until they answer it correctly in practice. Nothing new is stored: the
  list is worked out from `practice_logs` and mock `responses`. `/mistakes` shows the count,
  the split by subject and the newest 30 (wording only, no answers). A drill serves ten,
  oldest miss first, so one that is missed again waits behind the rest. Entry points: the
  dashboard, the Progress page, and "Retry your N wrong answers" on a mock result. A drill
  uses the daily practice allowance like any practice, and never serves a question of a mock
  that is still open. Blank mock answers are not mistakes; they are in the result review.
- **Calculator in the mock** (four functions and square root). It floats, can be dragged,
  and takes number keys; letters still answer the question.
- **Crossing out options in the mock**: the × beside an option, or Shift + A–E. Kept on the
  device with the rest of the sitting; it never changes an answer, and choosing a crossed-out
  option brings it back.
- **Dashboard.** The last mock shows its change against the one before and the distance to
  the target (out of 400 for a full four-paper UTME mock). Where the plan includes topic
  analytics, "Recommended next" names the weakest topic and starts ten questions on it.
- **Mock result** shows the change against the previous mock.

The calculator, crossing out and the comparison of percentages work as soon as the web app
is deployed. The mistakes list, the score out of 400 on the dashboard and the weakest-topic
card need the new `cbt` function; until it is deployed they stay hidden.

Not taken from the designs: offline question packs (they would put answers on the device and
bypass server-side limits), a projected score, phone-number sign-in, time-per-question
analysis (time per question is not recorded), Google sign-in (needs Google credentials from
the owner) and the quarterly plan (a pricing decision).

## Still needs the owner

1. **Deploy `cbt` and `paystack`**, then run `ops/launch-check.sql` (runbook §1).
   `go-live.sql` was run by the owner on 14 December 2026: 22,202 questions live (20,502
   objective, 1,672 theory with a marking guide, 28 with options but no answer key), 43
   archived, nothing left out; all five exams are switched on. Whether the two functions
   were deployed in the same sitting is not confirmed.
2. **Until both edge functions are deployed** (`cbt`, `paystack`) the live site runs the old
   server code: the 1,000-question cap, the 180-question marking risk, and no export or
   delete. The new web app shows a plain error for the two new actions until the deploy.
3. **Supabase Auth → URL configuration**: add `https://aceminds.name.ng/login?confirmed=1`
   and `https://aceminds.name.ng/reset` to the redirect allowlist.
4. **Paystack**: set `PAYSTACK_SECRET_KEY` and `SITE_URL` as function secrets, point the
   webhook at the `paystack` function, then make one real payment end to end.
5. **`support@aceminds.name.ng`** must be a working mailbox; the app and the policies send
   people there.
6. Done. The weekly backup works: both GitHub secrets are set and the first encrypted
   backup was made on 14 December 2026 (a restore from it has not been tried). Done on 13 December 2026: the owner accepted the
   Terms and Privacy pages as they are; `NEXT_PUBLIC_SENTRY_DSN` is set on Vercel (production
   and preview); `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST` (US cloud) are set
   on Vercel (production only, so preview builds do not count as visitors).
7. Done on 14 December 2026: WAEC, NECO, Post-UTME and University courses are switched on.
8. **The 28 questions that still had no answer after the repair** turned out to be WAEC essay
   questions whose parts had been filed as options. `ops/fixes/2026-12-14-essay-questions.sql`
   (owner to run) keeps 15 with a marking guide and withdraws 13. A review note starting
   "Essay question:" makes `bank-repair.sql` leave a question without options. The same
   faults ran through the WAEC theory papers (14 December 2026: of 1,687 live theory
   questions, 1,379 had a guide that only said "Answer not recorded" and 986 carried the
   Chief Examiner's report inside the question text). `bank-repair.sql` now handles them
   (sections 2g and 2h): the placeholder is emptied, the report is moved out of the question
   and kept as the marking guide where it says something, and a row with no question is
   withdrawn; it also turns the remaining HTML entities (`&rsquo;`, `&pi;`) into
   characters. **The owner must run `go-live.sql` again for this to reach the live bank.**
   The owner ran it on 14 December 2026: 20,502 objective, 1,106 theory with a guide, 515
   theory without one, 122 archived; `launch-check.sql` showed no `FIX` line.
   Questions that need a picture, a specimen or a missing passage are withdrawn by
   `ops/needs-a-picture.sql`. First run by the owner, 14 December 2026: 466 objective and
   185 theory withdrawn, leaving 20,036 objective, 1,082 theory with a guide and 354
   without. Three of its 30 still-live samples needed something not on file ("Table 3",
   "the mapped area", "The reaction above"); the rule now covers those and the owner is
   to run it again. One sample still had the examiner's report under a "Comments" heading,
   which step 2h and QA-17 did not know; both now do (owner to re-run `go-live.sql`).
   Still open: the theory questions without any marking guide.
   For any later question that does lack an answer: Admin → Bank
   health → "Needs an answer" (tap, or download the list, fill the answers in a spreadsheet
   and upload). See `supabase/aceminds/ops/README.md`.

9. **Import leftovers were open** (found by `launch-check.sql` on 14 December 2026): four
   import tables had row-level security off and were readable from outside with the public
   key, and import functions could be called by a signed-out visitor, `pdf_stage_tick` with
   the owner's rights. `ops/fixes/2026-12-14-lock-import-leftovers.sql` closed this: the
   owner ran it on 14 December 2026 and `launch-check.sql` then showed no `FIX` line and no
   scheduled job.

## Known limits, not fixed

- ~~A mock starts by reading the id of every published question in each of the student's
  subjects.~~ Fixed in migration `0008`: picking and per-topic counting happen inside the
  database. Until `go-live.sql` has been run the function falls back to the old way.
- Progress totals read up to 20,000 practice answers per student per page load.
- Editing a question's correct answer does not re-mark results already recorded.
- Two "Start mock" presses from two devices at the same instant can open two sessions.
