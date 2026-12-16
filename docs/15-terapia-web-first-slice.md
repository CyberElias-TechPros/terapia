# Terapia web: the first working slice

Written 15 December 2026. This records what `apps/terapia-web` does, the decisions behind it,
what was checked and how, and what still stands between this and a public release.

The specification is [the Terapia PRD](02-terapia-prd.md). The look comes from
`terapia/terapia_design_system.md` and the mock-ups beside it.

## What a person can do

| Screen | Address | What it does |
|---|---|---|
| Landing | `/` | Says what Terapia is and is not. |
| About, Privacy, Terms, Help | `/about`, `/privacy`, `/terms`, `/help` | Plain statements of limits, of what is kept where, the terms of use, and how to use the app (offline, home screen, passcode, moving to another phone, when to seek more help). |
| Crisis support | `/crisis` | Emergency number and helplines for Nigeria. Open to everyone, works with scripts off. |
| Welcome | `/welcome` | Three steps: the limits, the agreement (three ticks), optional name and focus. |
| Today | `/today` | The next lesson, an optional mood check-in, the tools, a plain count of what has been tried. |
| Learn | `/learn`, `/learn/<slug>` | Nine short lessons in five levels, each with an unmarked check. A lesson can be kept to come back to. |
| Tools | `/tools` | Every tool in one list, grouped by what it is for. |
| Thought record | `/thought-records`, `/thought-records/write` | Seven steps, saved as it is written, can be paused and resumed. |
| Small steps | `/steps` | Plan one small action in your own words, look back on it (did it, part of it, not this time), say how you felt in a word, plan it again or smaller. No dates, nothing overdue, no score. |
| Problem solving | `/problems`, `/problems/write` | Five written steps: the problem, options, good and hard sides, a choice, a first step. Finishing puts the first step on the small steps list. What happened is added later. |
| My plan for harder days | `/plan` | Early signs, what helps, what makes it worse, up to five people with call buttons, when to get more help. Prints. |
| Mood | `/mood` | A feeling, a strength from 0 to 10, an optional note. After three check-ins in 30 days, a plain count of the feeling words used. |
| Journal | `/journal` | Free writing or one of four prompts, tags, search. |
| Settings | `/settings` | Name, larger text, less motion, passcode lock, download my data, download a copy to read, restore from a file, delete everything. |
| No connection | `/offline` | Shown offline for a page not yet saved on the device. Carries the phone numbers itself. |
| Grounding | `/exercises/grounding` | 5-4-3-2-1. Works without the welcome steps. |
| Breathing | `/exercises/breathing` | In for 4, out for 6, for one to three minutes. Works without the welcome steps. |

## Decisions

**1. Next.js, not Vite.** [The architecture document](03-technical-architecture.md) names
Vite. This app uses Next.js 14 with MUI 5, the same as AceMinds, so the two products share one
set of build, test and hosting habits. Every page is built as a static file.

**1a. Christian and faith-based** (added after the first slice, by the owner's decision). Each
lesson ends with a passage under the heading "From Scripture": the words, the reference, and
two or three sentences on how it sits beside the skill. The reader picks the translation with
five buttons (KJV, NKJV, NIV, NLT, MSG); the passage changes at once and the choice is
remembered on the device. The Message groups verses, so its reference reads, for example,
"From Romans 12:1-2 (MSG)". Under the passage is the copyright notice its publisher requires,
and the About page lists all of them. The landing page, the
About page and the welcome steps say that Terapia is Christian. The crisis page is unchanged.
All 45 texts (nine passages, five translations) were copied by script from Bible text files,
not typed from memory, and three of the translations were compared across two separate
copies. They have not yet been compared with a printed Bible. They are part of each draft and
have not been reviewed by a clinician or by a Bible teacher. The reflection beside each
passage is labelled "Reflection · Ellis Graham", the name the owner gave Terapia's teaching
voice; the About page says what that is.

**2. Nothing leaves the browser.** There is no account, no server and no database in this
slice. What a person writes is kept in `localStorage` under the key `terapia.v1`. The shapes
follow the tables in `supabase/terapia/migrations`, so accounts and sync can be added later
without rewriting the screens. The cost is real and the app says so: notes do not follow a
person to another device, and clearing the browser's data removes them.

**2a. An optional passcode lock** (added after the first slice). On a shared phone a person
can seal their notes behind a passcode of six characters or more. The notes are then stored
only in sealed form, the app asks for the passcode on every opening and after five minutes
out of sight, and crisis support, grounding and breathing never ask for it. There is no reset:
a forgotten passcode means deleting everything, and the app says so three times before the
lock is set. How it works and what it does not protect against is in
[the threat model](17-terapia-threat-model.md).

**2b. Works without a connection** (added after the first slice). After a first visit the
browser keeps a copy of the app's own pages, crisis support first, so that every screen opens
with no network. Pages are fetched fresh when there is a connection, so a corrected helpline
number reaches people as soon as they are online. The copy never contains a note. The app can
be added to a phone's home screen.

**2c. Download and restore.** The downloaded file can be put back, on the same device or
another. Restoring only adds: notes in the file that are not on the device are added, the
newer copy of a note wins, and nothing is removed.

**3. No analytics and no error reporter.** The PRD forbids sending free text to analytics.
The simplest way to keep that promise is to load nothing from anywhere else. The content
policy allows only the site's own address, and the browser tests fail if a page asks for
anything off-site.

**4. Agreement before anything is kept.** Three records are made on step 2 of the welcome:
18 or older, the wellness disclaimer, and keeping notes on this device. Each carries the
version of the wording (`CONSENT_VERSION` in `src/lib/site.ts`) and the time. Crisis support,
grounding and breathing need no agreement and keep nothing.

**5. Live, with the lessons unreviewed** (owner's decision, 15 December 2026; this replaces
"preview until a clinician signs off"). All nine lessons were written from widely taught CBT
self-help material. No clinician has reviewed them. The site is live: no preview notice, no
draft label on a lesson, and search engines may list the public pages. What the app still
does:

- the About page says in plain words that a clinician has not reviewed the lessons;
- each lesson says it is general education and not advice about the reader's own situation;
- a lesson names a reviewer only when its `review` in `src/lib/content.ts` records one, and
  the build stops if a lesson is marked approved without a reviewer and a date;
- `NEXT_PUBLIC_TERAPIA_STAGE=preview` builds a test copy with a notice on every page, kept
  out of search engines.

A `live` build **fails** while any lesson lacks an approved review. CI checks that it fails.

**6. No streaks, scores or pressure.** Counts are plain ("1 of 9 lessons read"). The lesson
checks are not marked or kept. Mood history says it is not a measurement of health.

## Crisis contacts

The rule: a number is shown only if the organisation publishes it on its own website.

| Shown in the app | Source, read 15 December 2026 |
|---|---|
| Call 112 (national emergency number) | SURPIN's page: "If you are in immediate danger, call 112." Not confirmed on a government page. |
| SURPIN, 0800 078 7746, toll-free | `surpinng.com`. The page gives no opening hours; a third-party directory lists it as open at any hour, and the app words it that way. |
| MANI, WhatsApp +234 916 841 7413 | `mentallyaware.org`. The page gives this WhatsApp contact only: no phone number and no hours. |
| Find A Helpline | For people outside Nigeria. |

The mock-up `terapia_crisis_support_mobile` shows a MANI phone number (+234 809 111 6264).
It was left out because MANI's own page does not show it.

**Nobody has rung or messaged any of these to confirm that they answer.** That is an owner
task before release, and again every three months.

## What was checked

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | No errors. |
| `npx next build` | Succeeds. Every route is static. |
| `NEXT_PUBLIC_TERAPIA_STAGE=preview npx next build` | Succeeds: the test copy. |
| Browser tests, 360 px phone and 1280 px desktop | 117 tests on each screen size and 4 offline tests, 238 in all, all pass. |
| Automated accessibility check (axe, WCAG 2.2 A and AA rules) | No violation on any screen, at both sizes. Part of the browser tests. |
| Offline, with the network really removed | Every screen opens, notes save, links work. Part of the browser tests. |

The browser tests cover: every public page (one main heading, no sideways scroll, no off-site
request, no script error); crisis support one tap from every screen and working with scripts
off; the welcome steps and the redirect for newcomers; a full thought record including
resume after a reload and delete; mood; journal; settings, including the downloaded file's
contents and delete everything; grounding and breathing keeping nothing; the security headers;
the preview stage; damaged or older stored data; small steps, problem solving and the plan from start to finish; the passcode lock (sealed storage, wrong passcode, change, remove, forgotten, auto-lock, crisis support without it); download, the readable copy and restore; the browser refusing to save; the app with no network.

One fault was found by the tests and fixed: a thought record deleted within half a second of
being opened came back, because a pending autosave ran after the delete.

**Not checked:**

- Accessibility with a real screen reader, and colour contrast with a measuring tool. The PRD
  asks for WCAG 2.2 AA. The structure is in place (headings, labels, focus moved on each step,
  skip link, reduced motion) but nobody has audited it.
- Real phones. The tests use a desktop browser set to phone size.
- Safari and Firefox.
- Private browsing in real browsers. A test makes the browser refuse storage and checks the
  app says so and carries on in memory; real private windows differ between browsers.
- Offline use and the home-screen install on a real phone. The tests take the network away
  from a desktop browser.
- The passcode lock by anyone with security training.
- Six pieces of text where the accessibility tool could not measure contrast and left it for
  a person to judge.

## Before a public release

These need people, not code.

1. **Clinical review.** A named, qualified clinician reviews each lesson, the thought record
   wording, both exercises and the crisis page. [The roadmap](05-roadmap-and-milestones.md)
   already lists the clinical framework as the thing that blocks Terapia.
1a. **Scripture checked.** Someone the owner trusts to teach the Bible reads each passage in
   its context beside its lesson and compares each of the 45 texts with a printed Bible. The
   name and date then go in `SCRIPTURE_READER` in `src/lib/content.ts`, and each lesson shows
   them.
2. **Helplines rung.** Someone calls 112 and SURPIN and messages MANI, and records the date in
   `src/lib/crisis.ts`.
3. **Legal and data protection review.** The PRD requires NDPC and legal review. Mental health
   notes are sensitive data even when they stay on the device. The privacy page was written by
   the developer, not a lawyer.
4. **Hosting.** Done on 15 December 2026 at the owner's instruction: Vercel project
   `terapia-web` (root `apps/terapia-web`), public at <https://terapia.name.ng>, and
   live since the same day. The project called `terapia` still serves AceMinds. Both projects build
   from this repository, so a merge to `main` deploys both. The domain `terapia.name.ng` is attached, and the sitemap,
   `robots.txt` and page metadata name it. The first address, <https://terapia-web.vercel.app>,
   still serves the app and is not redirected, because a person's notes are kept by their
   browser under the address they were written at; it shows a strip saying where Terapia now
   lives and how to bring notes along.

## Not built yet

From the PRD's first release list: accounts and sync between devices, the admin and
clinical content screens, the mobile app. The Supabase schema in `supabase/terapia` is not
used by this slice. Three things in it need attention before it is:

- `thought_records` has no way to mark a record as unfinished; the app needs one.
- The seed has a slug typo, `how-ctbt-works`.
- The content read policies are `using (true)`, which would expose unpublished drafts.
