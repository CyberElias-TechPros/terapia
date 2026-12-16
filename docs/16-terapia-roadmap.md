# Terapia roadmap

Written in December 2026. This is the order of work for Terapia from the first working web
app to a public release and beyond. It replaces the week-by-week Terapia plan in
[the older roadmap](05-roadmap-and-milestones.md), which assumed a team and a start date that
do not exist.

It was planned with the [Terapia skills library](../.agents/terapia-skills/README.md): each
item names the skills that govern it. The agents that do the work explain it in
[Terapia's teaching voice, Ellis Graham](../.agents/terapia-skills/_persona/PERSONA.md); the voice does not
change any gate, rule or order below.

**No clinician, lawyer or user has reviewed this plan.** It is an agent's plan from the
project's own documents and should be among the first things those people correct.

## Decided

- **Terapia is Christian and faith-based** (owner, December 2026). Each lesson teaches a CBT
  skill and then reads a passage of Scripture beside it. This is what sets it apart from
  ordinary CBT apps, and a person is told before they begin.
- **Terapia is live without clinical review** (owner, 15 December 2026). The preview notice
  and the draft labels are removed, and the build no longer refuses to go live. The app must
  still never say or imply that a clinician has reviewed anything until one has.
- **The teaching voice is named Ellis Graham** (owner, December 2026). It has the mannerisms
  of a Christian Bible teacher. The agents work in it, and the reflection beside each passage
  in the app carries the name. It is an AI voice and says so if asked.

## Where things stand

- **Built:** a web app with nine draft lessons, each with a passage of Scripture in five translations the reader chooses between (KJV, NKJV, NIV, NLT, MSG), the thought record, small steps, problem solving, a plan for harder days, mood, journal, grounding,
  breathing, crisis support, an optional passcode lock, use without a connection, download, restore from a file, and delete. Everything stays in the browser. See
  [the first slice](15-terapia-web-first-slice.md) and [the threat model](17-terapia-threat-model.md).
- **Unreviewed:** every lesson is `draft` in the content file. The app never claims a review:
  a lesson names a reviewer only when one is recorded.
- **Not built:** accounts and sync, clinical content screens, the mobile app, a support
  address, an automated accessibility check, uptime checks.
- **Built but unreviewed, like the lessons:** small steps, problem solving and the plan for
  harder days (no clinician has seen their design); the terms of use and the privacy page (no
  lawyer has seen them); the passcode lock (no security reviewer has seen it).
- **Live** (owner, 15 December 2026): <https://terapia.name.ng>, Vercel project
  `terapia-web`. The first address, <https://terapia-web.vercel.app>, still works and points
  people to the domain; it must not be redirected, or notes written there would be stranded. Anyone can use it and search engines may list it. There is no preview notice
  and no draft label. The About page says a clinician has not reviewed the lessons.
  Gates A and B below have not been met: the owner chose to go live ahead of them. The work
  behind those gates is still to be done, and is now more urgent, not less.

Three things were meant to come before a public release. The release has happened without
them, by the owner's decision, so they are now owed. Only people can supply them:

1. A qualified clinician to review and sign off the content.
2. A Nigerian lawyer to review privacy, consent, terms and the regulatory position.
3. Someone to ring the helplines and confirm that they answer.

## Four gates

Work past a gate does not start because the work before it is slow.

| Gate | Meaning | What must be true |
|---|---|---|
| **A. Safe to show a few people** | A private pilot with invited adults | The clinician has agreed the pilot plan; the helplines have been rung; the consent text for the pilot exists |
| **B. Safe to publish** | Public, still with no accounts | Every lesson and exercise approved by a named clinician; every passage of Scripture checked in context by a named reader; privacy page, disclaimer and terms reviewed by a lawyer; an accessibility pass with a screen reader; support address with a safeguarding procedure |
| **C. Safe to hold data** | Accounts and sync | Impact assessment done; threat model done; a named data protection officer; processor agreements; breach plan; an outside security test |
| **D. Safe to charge** | A paid tier | Terms and refund policy reviewed; the always-free list enforced; an accountant's view on tax |

## Now

Work that can start today. Items marked **Agent** need nobody else. Items marked **Owner**
are short, and starting them early matters more than anything the agent can build, because
everything after Gate A waits on them.

| # | Outcome | Exit check | Who | Skills | Waits on |
|---|---|---|---|---|---|
| 1 | A clinician is engaged and the clinical framework is commissioned | A named, registered clinician with CBT training has agreed in writing to review, has said how they want to receive the work, and has been asked to set the framework: who the app is for and not for, the curriculum, the exercise library and the safety protocol | Owner | [`clinical-governance`](../.agents/terapia-skills/clinical-governance/SKILL.md), [`helpline-partnerships`](../.agents/terapia-skills/helpline-partnerships/SKILL.md) | Nothing |
| 2 | A lawyer is engaged | A Nigerian lawyer with data protection experience has the legal pack (item 6) | Owner | [`data-protection-law`](../.agents/terapia-skills/data-protection-law/SKILL.md) | Item 6 |
| 3 | **Done.** Terapia is hosted at its own address | Home page, crisis page, `robots.txt` and security headers checked on the real address; a roll-back tried once | Agent, after the owner says yes to a new hosting project | [`hosting-operations`](../.agents/terapia-skills/hosting-operations/SKILL.md) | Pull request 25 merged |
| 4 | The clinician has everything needed to review | A review pack per lesson and exercise: the text as shown on screen, where it appears, sources, open questions; plus a review log in `docs/` that records who reviewed what, when, and what changed. Each exercise also has the details the PRD asks for (who it is for, when not to use it, safety notes) | Agent | [`clinical-governance`](../.agents/terapia-skills/clinical-governance/SKILL.md), [`psychoeducation-writing`](../.agents/terapia-skills/psychoeducation-writing/SKILL.md) | Nothing |
| 4a | The Scripture in every lesson has been checked | Each of the 45 texts (nine passages in KJV, NKJV, NIV, NLT and MSG) confirmed word for word against a printed Bible, and each passage read in its context beside its lesson, by a person the owner names; the name and date recorded in `SCRIPTURE_READER` in `content.ts`, after which every lesson shows them. Passages added for the exercises, the journal prompts and the thought record's balanced-thought step, as drafts | Agent prepares the list; Owner names the reader | [`psychoeducation-writing`](../.agents/terapia-skills/psychoeducation-writing/SKILL.md), [`clinical-governance`](../.agents/terapia-skills/clinical-governance/SKILL.md) | Nothing |
| 5 | Every helpline has been told and rung | A register with source, date, who rang, what happened and the next date; letters sent to SURPIN and MANI; 112 confirmed on a government source or reworded | Agent drafts the register and letters; Owner sends and rings | [`helpline-partnerships`](../.agents/terapia-skills/helpline-partnerships/SKILL.md), [`crisis-safeguarding`](../.agents/terapia-skills/crisis-safeguarding/SKILL.md) | Nothing |
| 6 | The lawyer has everything needed to review. **Partly done:** draft terms of use are in the app at `/terms`, marked in the code as unreviewed; the rest of the pack is not written | A legal pack: data map, draft impact assessment, record of processing, draft terms of use, the consent and privacy wording, and one list of every point marked to confirm | Agent drafts; Lawyer reviews | [`data-protection-law`](../.agents/terapia-skills/data-protection-law/SKILL.md), [`data-protection-officer`](../.agents/terapia-skills/data-protection-officer/SKILL.md), [`health-claims-and-terms`](../.agents/terapia-skills/health-claims-and-terms/SKILL.md) | Nothing |
| 7 | **Done, unreviewed** ([threat model](17-terapia-threat-model.md)). The ways notes could be exposed are written down | A threat model for the app as it is and for the planned accounts design, each risk with a safeguard or a named acceptance | Agent | [`security-engineering`](../.agents/terapia-skills/security-engineering/SKILL.md) | Nothing |
| 8 | Accessibility problems that a machine can find are found and fixed | An automated accessibility check runs in CI on every screen; contrast measured for every colour pair; findings fixed | Agent | [`accessibility`](../.agents/terapia-skills/accessibility/SKILL.md), [`testing-qa`](../.agents/terapia-skills/testing-qa/SKILL.md) | Nothing |
| 9 | **Done.** The app works when the network does not | Lessons, exercises and the crisis page open offline after a first visit, proved by a test; storage being refused by the browser has a test | Agent | [`nextjs-react-frontend`](../.agents/terapia-skills/nextjs-react-frontend/SKILL.md), [`testing-qa`](../.agents/terapia-skills/testing-qa/SKILL.md) | Nothing |
| 10 | A plan for the pilot exists | Research question, who is invited, consent wording, session plan, what happens if someone becomes upset | Agent drafts; Clinician agrees | [`user-research`](../.agents/terapia-skills/user-research/SKILL.md), [`outcomes-research`](../.agents/terapia-skills/outcomes-research/SKILL.md) | Item 1 |

## Next

Shaped, and not started until its gate is open.

### Pilot (after gate A)

| # | Outcome | Exit check | Who | Skills |
|---|---|---|---|---|
| 11 | Five to eight invited adults have used Terapia on their own phones | Notes without names; a list of what was seen and how often; a decision for each finding; no participant's private writing collected | Owner runs; Agent prepares and writes up | [`user-research`](../.agents/terapia-skills/user-research/SKILL.md) |
| 12 | The main problems from the pilot are fixed and tested again | A second round finds none of the first round's blocking problems | Agent | [`calm-ux-design`](../.agents/terapia-skills/calm-ux-design/SKILL.md), [`ux-writing`](../.agents/terapia-skills/ux-writing/SKILL.md) |
| 13 | A real phone and a screen reader have been through every flow | Written pass with TalkBack on a low-cost Android phone, VoiceOver on an iPhone, and one desktop screen reader | Owner or a tester; Agent fixes | [`accessibility`](../.agents/terapia-skills/accessibility/SKILL.md) |

### Clinical sign-off and public release (gate B)

| # | Outcome | Exit check | Who | Skills |
|---|---|---|---|---|
| 14 | Every lesson, exercise and the crisis page is approved | Each item names its reviewer and date in the content file; the review log holds what was changed; each lesson shows its reviewer and the About page no longer says unreviewed | Clinician reviews; Agent applies changes | [`clinical-governance`](../.agents/terapia-skills/clinical-governance/SKILL.md) |
| 15 | The legal texts are reviewed | Privacy page, disclaimer, consent wording and terms of use carry the lawyer's changes; every point marked to confirm is answered; the regulatory position on being a wellness app is in writing | Lawyer reviews; Agent applies | [`data-protection-law`](../.agents/terapia-skills/data-protection-law/SKILL.md), [`health-claims-and-terms`](../.agents/terapia-skills/health-claims-and-terms/SKILL.md) |
| 16 | People can reach the project, safely | A support address; an automatic reply with the crisis contacts and a not-monitored notice; a safeguarding procedure agreed with the clinician; reply templates | Owner and Clinician; Agent drafts | [`support-safeguarding`](../.agents/terapia-skills/support-safeguarding/SKILL.md) |
| 17 | Someone outside the project is watching for outages | Uptime checks on the home page and the crisis page; a one-page runbook | Agent | [`hosting-operations`](../.agents/terapia-skills/hosting-operations/SKILL.md) |
| 18 | Terapia is public. **Partly done:** live, domain attached, search engines allowed; the signed checklist does not exist | Stage set to live; domain attached; search engines allowed; a release checklist signed by the owner, the clinician and the lawyer | Owner | [`hosting-operations`](../.agents/terapia-skills/hosting-operations/SKILL.md) |
| 19 | The first people hear about it, truthfully | A small first group invited through people the owner knows and the clinician's network; no medical claims; what they said is written down | Owner; Agent drafts | [`responsible-marketing`](../.agents/terapia-skills/responsible-marketing/SKILL.md) |

### More to practise (may run beside gate B work, as drafts)

| # | Outcome | Exit check | Who | Skills |
|---|---|---|---|---|
| 20 | **Built and live, not approved.** A person can plan one small step and look back on it; work through a problem; write a plan for harder days | Goals and activity planning built to a written requirement. The clinician has not approved the design; the owner's decision of 15 December 2026 to go live without review covers it, and it is in the clinician's queue with the lessons | Agent builds; Clinician approves | [`product-management`](../.agents/terapia-skills/product-management/SKILL.md), [`clinical-governance`](../.agents/terapia-skills/clinical-governance/SKILL.md) |
| 21 | **Done, unreviewed.** A shared phone is less of a risk | An optional passcode lock on opening the app; the design is set out in the threat model, which nobody with security training has reviewed | Agent | [`security-engineering`](../.agents/terapia-skills/security-engineering/SKILL.md), [`calm-ux-design`](../.agents/terapia-skills/calm-ux-design/SKILL.md) |

## Later

Directions, not promises. Each starts with a written requirement and its own gate.

| # | Direction | Gate | Skills | Notes |
|---|---|---|---|---|
| 22 | Accounts and sync between devices | C | [`accounts-database-sync`](../.agents/terapia-skills/accounts-database-sync/SKILL.md), [`data-protection-officer`](../.agents/terapia-skills/data-protection-officer/SKILL.md), [`security-engineering`](../.agents/terapia-skills/security-engineering/SKILL.md) | Needs access to the Terapia database project, which the agent does not have. Three known schema gaps to fix first. Accounts stay optional |
| 23 | Screens for clinicians to write, review and publish | C | [`admin-content-tooling`](../.agents/terapia-skills/admin-content-tooling/SKILL.md) | Only once a clinician is reviewing regularly. Until then the content file and pull requests are the system |
| 24 | Finding out whether it helps | B, plus ethics approval | [`outcomes-research`](../.agents/terapia-skills/outcomes-research/SKILL.md) | A university partner is the likeliest route |
| 25 | A phone app | B | [`mobile-app`](../.agents/terapia-skills/mobile-app/SKILL.md) | First decide whether an installable web app is enough |
| 26 | Other languages | B | [`localisation`](../.agents/terapia-skills/localisation/SKILL.md) | Each language needs its own translator, clinical reviewer and a helpline that answers in it |
| 27 | Paying for itself | D | [`business-finance`](../.agents/terapia-skills/business-finance/SKILL.md) | Grants and organisations first; a paid tier only with the always-free list enforced |

## Decisions only the owner can make

Each has a default the agent will follow unless told otherwise.

| # | Decision | Default |
|---|---|---|
| 1 | Who reviews the content | A clinical psychologist registered in Nigeria with CBT training. Nothing is published without one |
| 2 | Create a separate hosting project for Terapia now | **Decided by the owner:** yes, and live (15 December 2026) |
| 3 | Usage measurement | None until the pilot is over. After that, counts only, switched on by the person. The PRD allows analytics without free text; this default is stricter |
| 4 | Who can read synced notes | Nobody but the person: encrypt on the device. The cost is that a forgotten password can mean lost notes. The other choice is simpler to build, and the privacy page would then have to say the server could read them |
| 5 | Phone app or installable web app first | Installable web app. The web app can now be added to a home screen and works offline, so this default is what exists |
| 6 | When to charge | Not until the public version has run for three months. Try a grant or an organisation first |
| 7 | Languages | English only until the English content is approved |
| 8 | Bible translation | **Decided by the owner:** five, chosen by the reader on each passage: KJV (shown first; public domain), NKJV, NIV, NLT and MSG. The four modern ones are quoted under their publishers' standing terms for short quotation (up to 500 verses, 1,000 for the NKJV; never a whole book; under a quarter of the work), with each publisher's notice shown. Those terms are written with books and non-commercial use in mind, so write to the publishers before Terapia charges or quotes many more passages [confirm with the lawyer that an app is covered] |
| 9 | Who checks the Scripture | Someone you trust to teach the Bible reads each passage in its context beside the lesson and compares the wording of every translation with a printed Bible. Until you name them, the passages stay drafts with the lessons |

## What could make this fail

A pre-mortem: assume each phase failed, and ask why.

| Risk | Why it is likely | Safeguard |
|---|---|---|
| No clinician is ever engaged, and the app stays live and unreviewed | It costs money and the owner is one person | It is item 1, ahead of all building. Fallbacks: a university psychology department, a professional body, or a clinician paid per lesson. The app says on its About page and in its terms that the lessons are unreviewed, and must keep saying so until they are not |
| A helpline does not answer when someone needs it | Small organisations change numbers and hours | More than one contact; rung every three months; the page already says to try another; dead numbers removed the same day |
| Someone else reads a person's notes on a shared phone | Phones are shared and borrowed | The privacy page says so; delete everything is fast; an optional passcode lock seals the notes. Its limits are in the [threat model](17-terapia-threat-model.md) |
| An exercise makes someone feel worse | Self-help does not suit everyone | A way out on every exercise; the clinician sets when not to use each one; a route to report it once support exists |
| Notes are lost when a browser is cleared | Everything is on the device | The app says so; download is one tap and the file can be restored; sync is item 22 |
| A person forgets their passcode and loses their notes | There is no reset, by design | Said three times before the lock is set, with a box to tick; the lock is off unless the person turns it on |
| Accounts are built before the legal duties are met | It is the obvious next feature | Gate C. No sensitive data leaves a device until the impact assessment and the lawyer's answers exist |
| The scope drifts toward an AI chat companion | It is what many similar apps do, and what many source skills assume | Listed below as not being done, with the reason |
| A passage reads as blame to someone who is hurting | A verse beside a mental health skill can be heard as "you would not feel this if you had faith" | Passages are chosen where faithful people are weary or afraid and are met with help; the reflection invites and never instructs; the clinician is asked this question directly for every pairing; the About page says struggling is not weak faith |
| A confident, warm voice makes an unverified claim sound settled | The style speaks with conviction | The voice rule is conviction where the text is clear and "we do not know yet" where it is not; the voice is off for clinical, legal and crisis wording |
| These agent-written skills are taken as professional advice | They read with confidence | Each clinical and legal skill says it is not; the clinician and the lawyer are asked to review them |

## Not being done, and why

| Thing | Why not |
|---|---|
| An AI assistant or chat for users, for now | The PRD puts it in a later, constrained phase. It would read private writing and could say something unsafe to a person in distress. The voice for it is ready (the `user` surface of the prompt); what it waits for is the clinician's design and a tested crisis protocol |
| Scanning what people write for signs of danger | It breaks the privacy promise, misses most cases, and implies someone is watching |
| Questionnaires that score anxiety or depression | That is assessment. It needs a clinical design and may change the regulatory position |
| Streaks, badges, points, reminders by default | They press vulnerable people to come back |
| Community or social features, a therapist portal | Out of the first release in the PRD; each brings moderation and safeguarding duties |
| Under-18s | A different legal and clinical design |
| Advertising, tracking pixels, selling or sharing data | Incompatible with what the app holds |
| Helpline lists for other countries | Nobody has checked them. A link to an international directory is shown instead |

## Keeping this current

Update this file in the same pull request as any change that moves an item, opens a gate or
answers an owner decision. Review it at the end of each phase.
