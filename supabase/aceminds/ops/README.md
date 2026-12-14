# AceMinds operations SQL

Run these in the Supabase **SQL Editor** (project `xflxghjvzciwafxvbcwv`) while signed in as
the project owner. Every script is safe to re-run: a second run changes nothing. Scripts
that change data do their writes inside a transaction, so a failure leaves the database as
it was.

## Going live: one file

**`go-live.sql`** — paste the whole file and run it once. It puts the whole question bank
to use and switches every exam on. It is these scripts, in the only order that works:

1. `migrations/0006_multi_exam_catalogue.sql` — WAEC, NECO and Post-UTME catalogue, UTME mock paper.
2. `migrations/0007_whole_bank_in_use.sql` — University courses exam, theory practice, a mock
   paper for every exam, all exams on, admin fix queues.
3. `migrations/0008_server_side_picking.sql` — questions are picked and counted inside the database.
4. `migrations/0009_answer_key_tools.sql` — suggested answers, answers in bulk, options for a
   question that has none.
5. `migrations/0010_schema_catch_up.sql` — two columns the live database already has (no change there).
6. `ops/bank-repair.sql` — repairs the bank (below).
7. `ops/publish-all.sql` — publishes every question that has text.

`go-live.sql` is generated. Do not edit it; edit the parts and run
`node tools/build-go-live.mjs`. CI fails if it is out of date.

**Order with the server functions:** deploy `cbt` and `paystack`, then run `go-live.sql`
straight afterwards (`docs/10-aceminds-operations-runbook.md` §1). In between, practice works
and a mock may answer "no mock paper yet". The other order is worse: the old `cbt` on the new
database would hand theory questions to topic practice.

| Script | When | Changes data? |
|---|---|---|
| `go-live.sql` | Once, to go live. Again after any bulk import. | Yes |
| `launch-check.sql` | Straight after `go-live.sql`, and before launch. One query, one result grid: every `FIX` line must be cleared, `LOOK` lines are lists to read. Use this one in the SQL Editor, which shows only the last result of a file. | No |
| `qa-checks.sql` | After `go-live.sql` and after any import. PART 1 must return **0 rows**; PART 2 is a work list. | No |
| `exam-availability.sql` | To see how much content each exam has, or to take an exam off sale. | Only if you run a switch line |
| `security-audit.sql` | Before launch and after every migration. | No |
| `fixes/2026-12-14-essay-questions.sql` | Once. The 28 "options but no answer key" questions were WAEC essay questions whose parts had been filed as options: 15 get their text back and a marking guide, 13 are withdrawn. Its result also counts the same faults in the rest of the theory bank. | Yes |
| `fixes/2026-12-14-lock-import-leftovers.sql` | Once, and again after any import that adds tables or functions. Switches row-level security on for every `public` table that lacks it and stops visitors and students calling the import functions (`pdf_*`, `aloc_*`, `waec_*`, `smartest_*`, `syllabus_*`, `import_*`, `try_re`). Its result lists any scheduled job. | Yes (access rights only) |
| `needs-a-picture.sql` | After `go-live.sql`, and again after any import. Archives live questions that point at a picture, a specimen or a passage that is not on file (the app cannot show pictures), with a note that says why. Reads the wording, so it is a judgement; its result lists what was withdrawn and samples of what is still live. The file says how to bring them back. | Yes |
| `bank-repair.sql`, `publish-all.sql` | On their own after an import (they are also inside `go-live.sql`). | Yes |

## What `bank-repair.sql` does

Nothing is deleted except empty leftover topics and subjects.

1. **Homes.** Every topic moves under a subject that an exam offers. University course
   papers (`BFN303`, `BI0301`, `BUS322`, `GEN`, course-code topics inside school subjects) go
   to **University Course Papers** (`UNC`); `GST` courses stay under **General Studies** with
   their course titles; WAEC `IRS` joins **Islamic Studies**; seven misfiled topics go to their
   real subject, merging with a topic of the same name where one exists.
2. **Text.** HTML and scraper leftovers are turned into plain text. A question whose text was
   wiped gets it back from its saved version. A question with no bank code is given one.
   **Options.** A question with no answer options gets them back where they are on record:
   from its saved import version, or from its own text when the options were pasted into the
   question (`… A. Lagos B. Abuja C. Kano D. Jos`). The text is only split at the option
   letters. An essay question with parts `(a) Define … (b) State …` is left alone.
3. **Answer keys.** A question with no marked answer gets one where the answer is on record:
   in its saved import version, in an `Answer: B` left at the end of the question text (which
   is also removed, because it showed students the answer), or in an explanation that names a
   letter or repeats one option. Where several options are marked, the one the explanation
   names is kept; if it names none, all stay accepted. **No answer is ever guessed.**
4. **How each question is served.** Two or more options and a marked answer → **objective**
   (topic practice and mocks). Everything else → **theory** (self-marked practice). A single
   leftover "option" on an essay question becomes its marking guide.
5. **Copies.** Exact copies (same subject, text and options) are merged into one question that
   keeps the best explanation, the key, the year and every source credit. The other copy is
   archived with a note naming the question it was merged into.
6. **Archived course papers** that were archived only for being course papers come back.
   Questions withdrawn on purpose (a `reject` review) stay archived.

Every change that matters is written to `question_reviews` with a note starting
`Bank repair:`.

## What stays out

Only two kinds of question are not live after `go-live.sql`:

- **No text anywhere** — nothing to show a student. Listed in Admin → Bank health → "No
  question text"; writing the text there puts the question live.
- **Archived** — exact copies that were merged, and anything withdrawn on purpose.

Everything else is live, however rough. Admin → **Bank health** lists what still needs work:
questions that need an answer (one tap), a marking guide, or an explanation.

## Tests

`supabase/aceminds/tests` builds a database from the migrations, loads a fixture shaped like
the live bank (one question per defect), runs `go-live.sql` twice and checks the result:

```
cd supabase/aceminds/tests && npm install && npm test
```

## Sources

The owner's position (13 December 2026): the bank is built from openly available material
and all of it is to be used. `docs/07-dataset-sources.md` records what is known about each
source. Every source with live questions must be credited on the public `/sources` page.
To withdraw a source after a complaint, use `docs/10-aceminds-operations-runbook.md` §5.

## Questions that still have no answer

After the repair, some objective questions have options but no answer anywhere in the data,
and some questions have no options at all. Nobody can work those answers out from the data,
so the repair does not try. Students still get them, as self-marked theory practice (they see
the question, any options, and the notes on file, and mark themselves); they are kept out of
scored practice and mock exams. Each one becomes a normal objective question the moment a
person supplies the answer, in **Admin → Bank health**:

- **Needs an answer** — tap the right option. Where the data points at one (a marked copy of
  the same question elsewhere in the bank, or notes that mention exactly one option) it is
  shown as *Suggested*, with the reason; it is never applied without your tap.
- **Download this list (CSV)** → fill the `answer` column with A–E in a spreadsheet (share it
  with subject teachers) → **Upload answers (CSV)**. Up to thousands at a time. A question that
  already has a different answer is skipped and listed, never overwritten.
- **Needs a marking guide** → *This is an objective question — add its options* gives a
  question with no options its options and, if known, its answer.

`qa-checks.sql` PART 2 counts the same lists.
