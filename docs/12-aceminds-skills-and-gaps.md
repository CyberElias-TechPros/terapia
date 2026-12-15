# AceMinds: skills an AI agent needs, and what the app still lacks

Written 14 December 2026. Part 1 lists the skills and points to the library that holds them. Part 2 lists what the app still lacks, by area, with who has to act. It follows [`11-aceminds-gap-audit.md`](11-aceminds-gap-audit.md); where the two differ, this one is newer.

## Part 1: the 24 skills

All of them are in [`.agents/skills/`](../.agents/skills/README.md). Each was merged from the skills of at least ten public repositories and rewritten for this app. Every one assumes the same limit: the build costs nothing.

**Product and planning**

- [`product-requirements`](../.agents/skills/product-requirements/SKILL.md): Turn a request into a short requirement with user stories and testable acceptance criteria before any AceMinds code is written.
- [`planning-execution`](../.agents/skills/planning-execution/SKILL.md): Turn an AceMinds task into ordered, checkable steps, carry them out one at a time, and prove each before moving on.

**Design, words and access**

- [`ux-ui-design`](../.agents/skills/ux-ui-design/SKILL.md): Design AceMinds screens that a candidate can use one-handed on a small phone, in the existing MUI theme.
- [`accessibility`](../.agents/skills/accessibility/SKILL.md): Make AceMinds usable by keyboard, screen reader, zoom and low vision, to WCAG 2.2 AA.
- [`copywriting-content`](../.agents/skills/copywriting-content/SKILL.md): Write AceMinds page and interface text that a 16-year-old on a phone understands at once and that is true.

**Web app**

- [`nextjs-react-frontend`](../.agents/skills/nextjs-react-frontend/SKILL.md): Build and change the AceMinds web app (Next.js 14 App Router, React 18, MUI) the way the repo already does it.
- [`web-performance`](../.agents/skills/web-performance/SKILL.md): Keep AceMinds fast on a low-cost Android phone on a 3G-speed line with metered data.

**Server and data**

- [`backend-api-edge-functions`](../.agents/skills/backend-api-edge-functions/SKILL.md): Build and change the AceMinds server code: the cbt and paystack Supabase Edge Functions (Deno, TypeScript).
- [`postgres-supabase-database`](../.agents/skills/postgres-supabase-database/SKILL.md): Change the AceMinds schema, policies, functions and data safely.
- [`payments-billing`](../.agents/skills/payments-billing/SKILL.md): Take one-off payments through Paystack and turn them into the right plan access, exactly once.

**Safety and law**

- [`security-review`](../.agents/skills/security-review/SKILL.md): Find and close security holes in AceMinds: auth, row-level security, edge functions, secrets, payments and the public key.
- [`privacy-legal-compliance`](../.agents/skills/privacy-legal-compliance/SKILL.md): Keep AceMinds within Nigerian data-protection law and its own published terms, and keep the question bank's sources in order.

**Quality**

- [`testing-qa`](../.agents/skills/testing-qa/SKILL.md): Prove AceMinds changes work with tests that fail first, at the level where the risk is.
- [`code-review`](../.agents/skills/code-review/SKILL.md): Review an AceMinds change for correctness, safety and fit before it merges, and prepare your own change so it is easy to review.
- [`debugging`](../.agents/skills/debugging/SKILL.md): Find the root cause of an AceMinds fault before changing anything.

**Shipping and running**

- [`ci-cd-deployment`](../.agents/skills/ci-cd-deployment/SKILL.md): Keep AceMinds shippable: GitHub Actions checks, Vercel deploys, edge function deploys and live SQL, all on free tiers.
- [`observability-incident-response`](../.agents/skills/observability-incident-response/SKILL.md): Know when AceMinds is broken before users say so, and handle an outage calmly.
- [`technical-documentation`](../.agents/skills/technical-documentation/SKILL.md): Keep AceMinds documents true and short so the owner and the next agent can act on them.

**The question bank and learning**

- [`data-quality-content-ops`](../.agents/skills/data-quality-content-ops/SKILL.md): Keep the AceMinds question bank correct: import, check, repair, withdraw and publish questions without breaking live.
- [`assessment-learning-design`](../.agents/skills/assessment-learning-design/SKILL.md): Make AceMinds questions, explanations, mocks and feedback teach as well as test, in the style of JAMB, WAEC, NECO and Post-UTME.

**Reach, money and users**

- [`seo-aeo`](../.agents/skills/seo-aeo/SKILL.md): Make AceMinds easy to find in Google and in AI answers, with facts that match the live app.
- [`product-analytics`](../.agents/skills/product-analytics/SKILL.md): Measure whether AceMinds works for candidates using PostHog events, without collecting personal data.
- [`growth-pricing-launch`](../.agents/skills/growth-pricing-launch/SKILL.md): Decide what AceMinds charges, how the free plan leads to paid, and how to launch and grow with no ad budget.
- [`customer-support-ops`](../.agents/skills/customer-support-ops/SKILL.md): Answer AceMinds users quickly and usefully, and turn what they say into fixes.

## Part 2: what the app still lacks

Status words: **Owner** = only the owner can do it (live database, Supabase, Paystack, mailbox). **Build** = code not yet written. **Check** = built, not yet proven on live.

### A. Blocks taking money (do these first, in this order)

| # | What | Status |
|---|---|---|
| 1 | Set `PAYSTACK_SECRET_KEY` and `SITE_URL` as Supabase function secrets; deploy `cbt` and `paystack` | Owner |
| 2 | Point the Paystack webhook at the `paystack` function (one URL per Paystack business: do not replace one that another system uses) | Owner |
| 3 | Add `https://aceminds.name.ng/login?confirmed=1` and `https://aceminds.name.ng/reset` to Supabase Auth redirect URLs | Owner |
| 4 | Make `support@aceminds.name.ng` a working mailbox | Owner |
| 5 | Set up a free outside email sender (custom SMTP) in Supabase Auth. The built-in sender allows only a few emails an hour, so sign-up confirmations will fail once people arrive | Owner |
| 6 | One real payment on the cheapest plan, end to end: pay, see the plan unlock, see the row | Check |
| 7 | Check Vercel's plan terms. The free Hobby plan was, at last reading, for non-commercial use; a site that takes payments may need the paid plan or another free host | Owner |

### B. The question bank

| # | What | Status |
|---|---|---|
| 1 | Run the newest `ops/go-live.sql` (it now also applies migrations `0011` and `0012`), then `ops/needs-a-picture.sql`, then `ops/topic-cleanup.sql`; redeploy the `cbt` function | Owner |
| 2 | 354 theory questions have no marking guide | Build (content) |
| 3 | Questions can now carry pictures (migration `0011`, the `cbt` function, the app, Admin → Edit question → Pictures). The bank itself has none: each withdrawn question needs its picture drawn or sourced and uploaded by a person. Upload on live is not yet tried | Check, then content |
| 4 | Nobody has checked a sample of answer keys by hand. Accuracy is unknown | Check |
| 5 | Topic list. `ops/topic-cleanup.sql` merges same-named topics and reports look-alikes, cut codes and short codes for a person to judge; the public pages list only topics with live questions once `0012` is applied. Not yet run on live | Owner, then judge the report |
| 6 | "[N marks]" tags inside stems; cloze passages that do not show the gap; stray import marks | Build (data) |
| 7 | Editing a question's right answer does not re-mark results already recorded | Build |

### C. The candidate's journey

| # | What | Status |
|---|---|---|
| 1 | A signed-in walk through every screen on live, on a phone | Check |
| 2 | Browser tests exist (`apps/aceminds-web/e2e`, run by CI on a phone and a desktop screen). They run the app in demo mode, so they prove the screens, not the live server or payments | Done (demo mode) |
| 3 | The app does not work without a connection. A mock keeps answers through a short drop, but there is no offline mode | Build |
| 4 | "Share my score" on the result page (the phone's share sheet, or copy). No invite or referral link | Done (share); invite not built |
| 5 | No bookmarks or saved questions (the mistakes list is the only revisit tool) | Build |
| 6 | Two "Start mock" presses at the same instant: the database allows one running mock per learner (`exam_sessions_one_running_mock`, migration `0007`) and the function resumes the winner. This row was out of date | Done |
| 7 | Progress totals read up to 20,000 practice answers on each page load | Build |
| 8 | Screen-reader and keyboard checks on the practice and mock screens have not been done | Check |

### D. Safety, privacy and running the service

| # | What | Status |
|---|---|---|
| 1 | Security headers on every page | Done in this change (see below) |
| 2 | A full content policy that lists script, style, picture and request sources (`next.config.mjs`). Checked by the browser tests and by a build with live-style variables; sign-in, Sentry and PostHog under it on the live site still need one look | Check |
| 3 | No outside uptime check. Nothing tells the owner the site is down | Owner (a free monitor) |
| 4 | Sentry and PostHog are wired, but nobody has confirmed events arrive from live | Check |
| 5 | The weekly backup works; a restore from it has never been tried | Check |
| 6 | A data breach plan is written: [13-aceminds-data-breach-plan.md](13-aceminds-data-breach-plan.md). Two legal points in it need a lawyer | Owner (lawyer) |
| 7 | A lawyer has not read the Terms and Privacy pages | Owner |
| 8 | Supabase's free plan pauses a project that sits unused and caps the database at 500 MB. Watch size before big imports | Owner |

### E. Being found and growing

| # | What | Status |
|---|---|---|
| 1 | Submit the sitemap in Google Search Console and Bing Webmaster Tools | Owner |
| 2 | Social profile links, to add to the site's structured data | Owner |
| 3 | Run Google's Rich Results Test on one page of each type | Check |
| 4 | A launch plan is written: [14-aceminds-launch-plan.md](14-aceminds-launch-plan.md) | Done |
| 5 | School and teacher accounts are in the PRD and not built | Build |

## Done in the change that added this document

- Security headers on the live site: `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and a content policy that blocks framing by other sites, plug-ins and a changed base address. Left out of `next dev`. Checked on a production build.
- The line under the price cards said "Early pricing — designed for testing, not locked in." It now says payments are handled by Paystack and that AceMinds never sees card details. The matching badge on the upgrade screen now says "Pay once — nothing renews by itself".
- The "drill my mistakes" buttons now record a `mistakes_retry` event.
- The skills library and its check (`node tools/check-skills.mjs`), run by CI.

## Done in the change after that (15 December 2026)

- Browser tests: 29 tests, each on a 360 px phone and a desktop screen, run by CI. Their first run found that seven signed-in screens had no main heading (`h1`); fixed.
- Pictures for questions: migration `0011`, the `cbt` function, the practice, theory, mock and review screens, and an upload panel in Admin.
- A full content policy on the live site (preview builds keep the short one, so Vercel's toolbar works).
- `ops/topic-cleanup.sql`, migration `0012` and public topic pages that list only topics with live questions. The public catalogue now reads every page of a long list; before, a list over 1,000 rows could be cut short.
- "Share my score" on the result page, with a `result_shared` event.
- Clear messages when a practice or theory question is held by an open mock.
- The data breach plan and the launch plan.

Still **Build** after this change: 354 theory questions without a marking guide; "[N marks]" tags and cloze gaps in stems; re-marking past results when an answer key is corrected; offline use; bookmarks; an invite link; lighter progress totals; school and teacher accounts.
