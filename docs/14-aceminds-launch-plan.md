# AceMinds: launch plan

A plan for the first eight weeks after payments work. It uses only free channels and only
numbers the app already records. Nothing here is a forecast: there are no sign-up or
revenue targets, because there is no data yet to base one on. The first two weeks exist to
get that data.

## Before anyone is invited

Every box in section A of [the gaps list](12-aceminds-skills-and-gaps.md) is ticked, and:

- [ ] One real payment made and seen to unlock the plan.
- [ ] A signed-in walk through every screen on a phone, on the live site.
- [ ] The sign-up email arrives within a minute (custom SMTP set up).
- [ ] `support@aceminds.name.ng` is read daily.
- [ ] An outside uptime monitor is watching the home page.

Inviting people before these is how a launch loses its first users for good.

## Who first

Candidates sitting the next UTME, because the app is strongest there: a four-paper timed
mock, a score out of 400, and the largest share of the question bank. WAEC and NECO
candidates come second; their papers are sat one subject at a time and the app supports
that, but the theory papers are self-marked.

Start with people the owner can talk to, not with adverts:

1. **Ten to twenty candidates the owner knows** (a class, a tutorial centre, a church or
   mosque youth group). Sit with two or three while they use it. Watch where they stop.
2. **One tutorial centre or school teacher** who will set a mock as homework. One teacher
   reaches a class; ask for nothing in return but honest complaints.
3. Only then, public channels.

## Channels, in order of effort

| Channel | What to do | Why |
|---|---|---|
| WhatsApp | The "Share my score" button on the result page sends a ready message. Ask the first users to share one result to their class group | Candidates already swap past questions there; a score is a reason to post |
| Search | Submit the sitemap in Google Search Console and Bing Webmaster Tools. The topic pages are built to be found | Slow, free, and it compounds |
| Telegram and Facebook study groups | Answer a real question with a link to the matching topic page. One link per answer, no flooding | Groups remove adverts and keep helpful answers |
| Tutorial centres | A one-page note for the centre owner: free plan for every student, what a mock looks like, who to call | Centres want mock practice and rarely have a CBT lab |
| X / Instagram / TikTok | A short clip of one past question worked through, with the topic link | Only if someone will keep it up weekly; an abandoned account is worse than none |

Do not buy adverts in the first eight weeks. Until the numbers below are known, there is no
way to tell whether an advert paid for itself.

## What to measure

All of these are events the app already sends to PostHog (`src/lib/analytics.ts`). Build
one dashboard with this funnel and look at it every Monday.

| Step | Event | Question it answers |
|---|---|---|
| Arrived | page view on `/` or a topic page | Are people finding it, and from where? |
| Signed up | `signup` | Does the landing page convince? |
| Set up | `onboarding_complete` | Is setup too long? |
| First practice | `practice_start`, `practice_complete` | Do they reach a question on day one? |
| First mock | `mock_start`, `mock_complete` | Do they finish a timed paper? |
| Came back | a second `practice_start` on a later day | Is it a habit or a visit? |
| Hit the free limit | `quota_blocked` | Is the free plan the right size? |
| Looked at paying | `upgrade_view`, `checkout_start` | Does the limit lead to the price page? |
| Paid | `pay_success` | Does the price page convince? |
| Told someone | `result_shared` | Is word of mouth happening? |

Two numbers matter more than the rest in the first month:

- **First practice on the day of sign-up.** If most sign-ups never answer a question,
  nothing later in the funnel can be fixed by marketing.
- **Came back within seven days.** A candidate who returns is the only real evidence the
  app helps.

## Listening

- Every report from the "Report this question" button is read within two days (Admin →
  Reports). A wrong answer key costs more trust than any missing feature.
- Ask each of the first twenty: what did you expect that was not there? Write the answers
  down word for word.
- Keep a list of every support email by cause. Three emails about the same thing is a bug.

## Rules for what is said in public

- No pass-rate claims, no "students scored X", no testimonials that were not written by a
  real user who agreed to be quoted.
- Say the questions are past questions gathered from public sources and that answer keys
  can be wrong; say how to report one.
- The score out of 400 is an estimate. Say so wherever it is quoted.
- Prices are quoted with the words "one payment, nothing renews by itself".

## Week by week

| Week | Do | Decide at the end |
|---|---|---|
| 0 | Tick the "before anyone is invited" list | Go or wait |
| 1–2 | Ten to twenty known candidates; watch three in person; fix what stops them | Is first-day practice working? |
| 3–4 | One teacher or centre; sitemap submitted; first shared scores | Do people come back in week two? |
| 5–6 | Study groups and search; answer every report | Which channel sends people who stay? |
| 7–8 | Put effort into the one channel that worked; drop the rest | Is the free limit and the price right? Change one, not both |

## Not in this plan

School and teacher accounts (in the PRD, not built), referral rewards, paid adverts, an
Android app. Each waits until the funnel above shows where the loss is.
