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
| 1 | Run the newest `ops/go-live.sql`, then `ops/needs-a-picture.sql` | Owner |
| 2 | 354 theory questions have no marking guide | Build (content) |
| 3 | Questions that need a picture are withdrawn, not shown: `question_assets` exists but nothing fills or shows it | Build |
| 4 | Nobody has checked a sample of answer keys by hand. Accuracy is unknown | Check |
| 5 | Topic list: short codes, codes cut at 64 characters, topics filed under the wrong subject, near-duplicates, topics with no live questions | Build (data) |
| 6 | "[N marks]" tags inside stems; cloze passages that do not show the gap; stray import marks | Build (data) |
| 7 | Editing a question's right answer does not re-mark results already recorded | Build |

### C. The candidate's journey

| # | What | Status |
|---|---|---|
| 1 | A signed-in walk through every screen on live, on a phone | Check |
| 2 | No automated browser tests. Sign-up, practice, mock, results and upgrade are checked by hand only | Build |
| 3 | The app does not work without a connection. A mock keeps answers through a short drop, but there is no offline mode | Build |
| 4 | No way to share a result or invite a friend | Build |
| 5 | No bookmarks or saved questions (the mistakes list is the only revisit tool) | Build |
| 6 | Two "Start mock" presses from two devices at the same instant can open two sessions | Build |
| 7 | Progress totals read up to 20,000 practice answers on each page load | Build |
| 8 | Screen-reader and keyboard checks on the practice and mock screens have not been done | Check |

### D. Safety, privacy and running the service

| # | What | Status |
|---|---|---|
| 1 | Security headers on every page | Done in this change (see below) |
| 2 | A full content policy that lists script and style sources. Needs a browser walk through every signed-in screen first, because a wrong list breaks the app | Build |
| 3 | No outside uptime check. Nothing tells the owner the site is down | Owner (a free monitor) |
| 4 | Sentry and PostHog are wired, but nobody has confirmed events arrive from live | Check |
| 5 | The weekly backup works; a restore from it has never been tried | Check |
| 6 | No written plan for a data breach (who decides, how users and the Commission are told) | Build (document) |
| 7 | A lawyer has not read the Terms and Privacy pages | Owner |
| 8 | Supabase's free plan pauses a project that sits unused and caps the database at 500 MB. Watch size before big imports | Owner |

### E. Being found and growing

| # | What | Status |
|---|---|---|
| 1 | Submit the sitemap in Google Search Console and Bing Webmaster Tools | Owner |
| 2 | Social profile links, to add to the site's structured data | Owner |
| 3 | Run Google's Rich Results Test on one page of each type | Check |
| 4 | No launch plan on paper: first group, channels, what to measure | Build (document) |
| 5 | School and teacher accounts are in the PRD and not built | Build |

## Done in the change that added this document

- Security headers on the live site: `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and a content policy that blocks framing by other sites, plug-ins and a changed base address. Left out of `next dev`. Checked on a production build.
- The line under the price cards said "Early pricing — designed for testing, not locked in." It now says payments are handled by Paystack and that AceMinds never sees card details. The matching badge on the upgrade screen now says "Pay once — nothing renews by itself".
- The "drill my mistakes" buttons now record a `mistakes_retry` event.
- The skills library and its check (`node tools/check-skills.mjs`), run by CI.
