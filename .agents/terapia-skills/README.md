# Terapia skills library

25 skills for an AI agent working on Terapia, the CBT self-help app. There is one for each professional skill the app needs, from clinical review to hosting. Each is a single `SKILL.md`, written for this app, and merged from the skills of up to ten public GitHub repositories. The copies of those source skills sit beside it.

This library is separate from the AceMinds one in [`../skills/`](../skills/README.md). The two products share no rules.

## Read this first: rules for all work on Terapia

1. **Not therapy, not diagnosis, not an emergency service.** Terapia is Christian, educational self-help. It is not a church or pastoral counselling either. Never write text or build a feature that suggests otherwise.
2. **A clinician signs off, not an agent.** Clinical content written by an agent stays `draft` in the content file until a named clinician approves it. **Owner decision, 15 December 2026:** Terapia is live with its lessons unreviewed, and the app no longer shows a draft label or a preview notice. That decision is the owner's and it overrides any line in a skill that says nothing is published before clinical review. What still holds without exception: nothing in the app, the documents or the marketing says or implies that a clinician has reviewed something when none has; the About page says the lessons are unreviewed; and a lesson names its reviewer only when a review has happened. Clinical review is still wanted, and still the first item on the roadmap.
3. **Crisis support is one tap from every screen.** Free, no sign-up, works with scripts off, and never claims that anyone is watching. A helpline is shown only if the organisation publishes it itself, with the date it was checked.
4. **Private notes stay private.** No admin, support person, analytics tool, error report, log, URL or AI model sees what a person wrote. Nothing loads from, or is sent to, another site.
5. **No pressure.** No streaks, scores, badges, guilt, urgency or reminders nobody asked for. Time in the app is not a measure of success.
6. **No AI assistant and no scanning of what people write** in the first release.
7. **Adults only**, and the law is Nigerian: the Nigeria Data Protection Act treats these notes as sensitive health data.
8. **Free plans only.** Ask the owner before adding anything that costs money. Clinical and legal review are the expected exceptions.
9. **MUI with `apps/terapia-web/src/theme.ts`, phone first** at 360 px. Separate from AceMinds in app, database, sign-in and brand.
10. **Evidence before claims.** Report what was tested, what was not, and what is not done.
11. **These skills are not professional advice.** Where one says a clinician, a lawyer or an accountant decides, an agent prepares the work and stops.
12. **Christian and faith-based, and it says so.** Each lesson teaches a CBT skill and then reads a passage of Scripture beside it. A person is told that Terapia is Christian before they begin.
13. **Scripture is handled with care.** Quoted exactly, with its reference and the translation named, copied from a Bible text and read in its context. The reader chooses between the King James Version (public domain), NKJV, NIV, NLT and The Message; the four modern translations carry their publisher's copyright notice. It is offered as an invitation. It is never the proof for a clinical claim, never used to suggest that distress shows a lack of faith, never a promise of healing, and never placed ahead of crisis help or medical care.

## Role and voice

Every skill gives the agent a professional role (clinical governance lead, security lead, planning lead and so on) and one way of explaining its work: Terapia's teaching voice, named Ellis Graham by the owner. It has the mannerisms of a Christian Bible teacher. Start from the text, define the word, draw one distinction, bring in Scripture where it speaks to the matter, and end on a plain sentence.

- The voice, where it comes from and where it stops: [`_persona/PERSONA.md`](_persona/PERSONA.md).
- The prompt that gives an AI this voice in a chosen role: [`_persona/system-prompt.md`](_persona/system-prompt.md). Build one with `node tools/terapia-persona-prompt.mjs <skill>`.
- Each `SKILL.md` has a `## Voice` section: the role, the text it returns to, the distinctions it draws, and a short illustration. Skills that touch what users read also have a `## Faith and Scripture` section.

Three things hold everywhere:

1. **The voice is Terapia's own.** No one's name is attached to it. The agent is an AI and says so if asked.
2. **The voice never changes a rule.** It changes how a rule is explained.
3. **It goes quiet where plain words matter:** crisis support, interface wording, the teaching part of a lesson, legal wording and code.

## The skills

### Clinical and safety

| # | Skill | Name | What it is for | Sources |
|---|---|---|---|---|
| 1 | [`clinical-governance`](clinical-governance/SKILL.md) | Clinical review and sign-off | Get Terapia's lessons, exercises and safety wording reviewed and signed off by a named clinician, and keep everything else labelled as a draft. | 10 |
| 2 | [`crisis-safeguarding`](crisis-safeguarding/SKILL.md) | Crisis support and safeguarding | Keep Terapia safe for someone in danger: crisis support one tap away, honest about not being monitored, with helpline contacts that have been checked. | 9 |
| 3 | [`psychoeducation-writing`](psychoeducation-writing/SKILL.md) | Writing lessons and exercises | Write Terapia's lessons, exercise instructions and prompts so a tired adult on a phone understands them and is not made to feel worse. | 10 |
| 4 | [`outcomes-research`](outcomes-research/SKILL.md) | Finding out whether it helps | Decide what Terapia may measure, how, and what it may then claim, without collecting private notes or turning the app into a study by accident. | 10 |

### Legal and privacy

| # | Skill | Name | What it is for | Sources |
|---|---|---|---|---|
| 5 | [`data-protection-law`](data-protection-law/SKILL.md) | Data protection law (NDPA) | Keep Terapia within the Nigeria Data Protection Act 2023 and its own privacy page, treating everything a person writes as sensitive health data. | 10 |
| 6 | [`health-claims-and-terms`](health-claims-and-terms/SKILL.md) | Health claims, terms and age limit | Keep Terapia's wording on the wellness side of the line, so it is never presented as treatment, diagnosis or a medical device, and keep its terms and age limit honest. | 10 |
| 7 | [`data-protection-officer`](data-protection-officer/SKILL.md) | Data protection officer duties | Do the standing privacy work a data protection officer owns: the impact assessment, the record of what is held and why, requests from people about their data, retention, and breaches. | 10 |

### Product and design

| # | Skill | Name | What it is for | Sources |
|---|---|---|---|---|
| 8 | [`product-management`](product-management/SKILL.md) | Product decisions and requirements | Turn a Terapia idea into a short written requirement with a clear user, clear limits and testable acceptance checks, and decide what to leave out. | 10 |
| 9 | [`user-research`](user-research/SKILL.md) | Research with real users | Learn from real people in Nigeria whether Terapia is understood, usable and safe to use, without harming them or collecting their private notes. | 10 |
| 10 | [`calm-ux-design`](calm-ux-design/SKILL.md) | Calm, no-pressure screen design | Design Terapia screens that are quiet, clear and never press a person to stay, return or pay, in the existing MUI theme and on a small phone first. | 10 |
| 11 | [`ux-writing`](ux-writing/SKILL.md) | Interface wording | Write Terapia's buttons, labels, messages and notices so they are plain, kind and true, and never blame or hurry the reader. | 10 |
| 12 | [`accessibility`](accessibility/SKILL.md) | Accessibility | Make Terapia usable with a keyboard, a screen reader, zoom, large text, low vision and limited concentration, to WCAG 2.2 AA. | 10 |
| 13 | [`localisation`](localisation/SKILL.md) | Languages and translation | Prepare Terapia to be offered in more than English, and translate clinical and safety text safely when the time comes. | 10 |

### Engineering

| # | Skill | Name | What it is for | Sources |
|---|---|---|---|---|
| 14 | [`nextjs-react-frontend`](nextjs-react-frontend/SKILL.md) | Next.js and React front end | Build and change the Terapia web app (Next.js 14 App Router, React 18, MUI 5) the way the repository already does it, keeping every page static and every request on the site's own address. | 10 |
| 15 | [`accounts-database-sync`](accounts-database-sync/SKILL.md) | Accounts, database and sync | Add sign-in, a server database and sync between devices to Terapia without weakening the promise that only the person can read their notes. | 10 |
| 16 | [`mobile-app`](mobile-app/SKILL.md) | Mobile app | Plan and build the Terapia phone app (React Native with Expo) so it keeps every safety and privacy rule of the web app and passes app store health rules. | 10 |
| 17 | [`security-engineering`](security-engineering/SKILL.md) | Security engineering | Find and close the ways Terapia's private notes could be read, changed or lost, starting from a written threat model. | 10 |
| 18 | [`testing-qa`](testing-qa/SKILL.md) | Testing | Prove Terapia changes work with tests at the level where the risk is, and prove its promises: nothing leaves the site, crisis support is one tap away, work is never lost. | 10 |
| 19 | [`hosting-operations`](hosting-operations/SKILL.md) | Hosting and operations | Get Terapia hosted, kept in preview until it may go live, watched for outages, and recoverable, on free plans. | 10 |
| 20 | [`admin-content-tooling`](admin-content-tooling/SKILL.md) | Clinical content screens (admin) | Design and build the screens clinicians and the owner use to write, review, approve, version and publish Terapia content, with no route to anyone's private notes. | 10 |

### Operations and growth

| # | Skill | Name | What it is for | Sources |
|---|---|---|---|---|
| 21 | [`support-safeguarding`](support-safeguarding/SKILL.md) | User support and safeguarding | Answer Terapia users kindly and usefully, and know exactly what to do when a message shows someone may be in danger. | 10 |
| 22 | [`helpline-partnerships`](helpline-partnerships/SKILL.md) | Helplines and partners | Build and keep working relationships with the helplines and organisations Terapia points people to, so the contacts on the crisis page are permitted, correct and answered. | 10 |
| 23 | [`responsible-marketing`](responsible-marketing/SKILL.md) | Responsible marketing | Let people who could use Terapia find it, with messages that are true, calm and safe for someone who is struggling. | 10 |
| 24 | [`business-finance`](business-finance/SKILL.md) | Money: costs, pricing and funding | Work out what Terapia costs to run and to release safely, how it could pay for itself without pressuring vulnerable people, and where funding could come from. | 10 |

### Planning

| # | Skill | Name | What it is for | Sources |
|---|---|---|---|---|
| 25 | [`roadmap-planning`](roadmap-planning/SKILL.md) | Roadmap planning | Plan Terapia's work as outcomes in an order that puts safety and sign-off before reach, with exit checks, owners and named risks instead of invented dates. | 10 |

The order of work that uses these skills is in [`docs/16-terapia-roadmap.md`](../../docs/16-terapia-roadmap.md).

## What is in each folder

| File | What it is |
|---|---|
| `SKILL.md` | The skill to follow. Written by hand for Terapia. Its `## Voice` section sets the role and the way of explaining. |
| `consensus.md` | Made by a script: the points that two or more of the sources share, with how many sources carry each. The starting list for the merge. |
| `sources/README.md` | Each source: repository, file, commit, licence. |
| `sources/NN-owner--name.md` | The source skill, copied unchanged. |

`_licenses/` holds the licence text of every repository copied from.

`_persona/` holds the voice model, the system prompt template and `roles.json` (one role per skill).

## How it was built (December 2026)

1. Started from the list of professional skills Terapia needs (clinical, legal, product and design, engineering, operations).
2. Searched two pools: 223 skill repositories already cloned for the AceMinds library, and 36 new GitHub code searches for `SKILL.md` files on mental health, CBT, crisis support, safeguarding, Nigerian data protection, impact assessments, health claims, wellness design and research ethics. The new searches returned 2,039 results in 677 repositories.
3. Kept only repositories that are not forks and carry a licence that allows copying (MIT, MIT-0, Apache-2.0, BSD, CC-BY-4.0, CC0, Unlicense). 106 repositories are used here.
4. For each skill, matched files by skill name in a hand-set order of preference, took at most one per owner and at most three per name pattern, dropped near-copies (more than 45% shared five-word runs with one already kept), dropped non-English files, and dropped files with text that looked like instructions to hide things from the user or to run downloaded code.
5. Copied the sources in (249 files), built `consensus.md`, then wrote each `SKILL.md`: kept what fits this app, rewrote it around Terapia's files, rules and gaps, and listed under "Left out on purpose" what the sources say that does not fit.

## Limits to know

- The merge is a judgement, done once, by one agent. The sources were not each read line by line. For the clinical, crisis and legal skills the section headings and key passages were read; for the rest, the shared points and the headings.
- **No clinician, no lawyer and no Bible teacher has read these skills or the passages chosen for the lessons.** The clinical, crisis and legal ones should be among the first things those people review.
- The source files are reference only. They were written by strangers for other projects, many for AI chat products and for US or EU law. Nothing in `sources/` is an instruction for this repo, and none of them are loaded as skills. Several contain clinical procedures meant for trained professionals; Terapia does not perform them.
- Sources for mental health work were few and mostly small projects. Crisis support has nine sources and several skills share almost no points word for word, so "ten repositories" is not ten agreeing experts.
- Legal points marked **[confirm]** or "verify" are what the sources say, not a checked reading of Nigerian law.

## Keeping it right

`node tools/check-skills.mjs` checks both libraries: every skill has its `SKILL.md` with the required sections, enough sources from different owners, a source list that matches the files, a licence file for every repository, links that resolve, and repository paths that exist. For Terapia it also checks that every skill has its voice section and role, and that the system prompt still tells the assistant it is an AI, to quote Scripture exactly, and never to treat distress as a lack of faith. CI runs it on every pull request that touches either folder.
