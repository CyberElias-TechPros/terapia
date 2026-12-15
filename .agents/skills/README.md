# AceMinds skills library

24 skills for an AI agent working on AceMinds. Each one is a single `SKILL.md`, written for this app, and merged from the skills of at least ten public repositories. The copies of those source skills sit beside it.

This library is for AceMinds only. Terapia has its own, with different rules: [`../terapia-skills/`](../terapia-skills/README.md).

## Read this first: rules for all work on AceMinds

1. **It must cost nothing.** Only free tools and free plans: Vercel, Supabase, GitHub Actions, Sentry, PostHog. Paystack has no set-up fee but takes a share of each payment. Do not add a paid service or a feature that needs one.
2. **The server decides.** Limits, marking, plan access and money are checked in the `cbt` and `paystack` edge functions and in the database, never in the browser.
3. **The answer key stays private.** Question text and answers are never readable with the public key.
4. **One source for public facts.** Prices, limits, FAQ answers and counts come from `apps/aceminds-web/src/lib/site.ts` and the live catalogue.
5. **Say only what is true on live.** No invented numbers, ratings, pass rates or approval by an exam body.
6. **MUI with `src/theme.ts`.** No Tailwind, no pasted design markup. Phone first.
7. **Merging deploys the web app only.** SQL on live and edge function deploys are done by the owner; every hand-over lists those steps in order.
8. **Evidence before claims.** Report what was tested, what was not, and what is not done.

## The skills

| # | Skill | Name | What it is for | Sources |
|---|---|---|---|---|
| 1 | [`product-requirements`](product-requirements/SKILL.md) | Product requirements | Turn a request into a short requirement with user stories and testable acceptance criteria before any AceMinds code is written. | 12 |
| 2 | [`planning-execution`](planning-execution/SKILL.md) | Planning and carrying out work | Turn an AceMinds task into ordered, checkable steps, carry them out one at a time, and prove each before moving on. | 12 |
| 3 | [`ux-ui-design`](ux-ui-design/SKILL.md) | Screen and interaction design | Design AceMinds screens that a candidate can use one-handed on a small phone, in the existing MUI theme. | 12 |
| 4 | [`accessibility`](accessibility/SKILL.md) | Accessibility | Make AceMinds usable by keyboard, screen reader, zoom and low vision, to WCAG 2.2 AA. | 12 |
| 5 | [`copywriting-content`](copywriting-content/SKILL.md) | Words on the page | Write AceMinds page and interface text that a 16-year-old on a phone understands at once and that is true. | 12 |
| 6 | [`nextjs-react-frontend`](nextjs-react-frontend/SKILL.md) | Next.js and React front end | Build and change the AceMinds web app (Next.js 14 App Router, React 18, MUI) the way the repo already does it. | 12 |
| 7 | [`web-performance`](web-performance/SKILL.md) | Web speed on slow phones and networks | Keep AceMinds fast on a low-cost Android phone on a 3G-speed line with metered data. | 12 |
| 8 | [`backend-api-edge-functions`](backend-api-edge-functions/SKILL.md) | Edge functions and API | Build and change the AceMinds server code: the cbt and paystack Supabase Edge Functions (Deno, TypeScript). | 12 |
| 9 | [`postgres-supabase-database`](postgres-supabase-database/SKILL.md) | Postgres and Supabase database | Change the AceMinds schema, policies, functions and data safely. | 12 |
| 10 | [`payments-billing`](payments-billing/SKILL.md) | Payments and plans (Paystack) | Take one-off payments through Paystack and turn them into the right plan access, exactly once. | 12 |
| 11 | [`security-review`](security-review/SKILL.md) | Security review | Find and close security holes in AceMinds: auth, row-level security, edge functions, secrets, payments and the public key. | 12 |
| 12 | [`privacy-legal-compliance`](privacy-legal-compliance/SKILL.md) | Privacy, terms and content rights | Keep AceMinds within Nigerian data-protection law and its own published terms, and keep the question bank's sources in order. | 12 |
| 13 | [`testing-qa`](testing-qa/SKILL.md) | Testing | Prove AceMinds changes work with tests that fail first, at the level where the risk is. | 12 |
| 14 | [`code-review`](code-review/SKILL.md) | Code review | Review an AceMinds change for correctness, safety and fit before it merges, and prepare your own change so it is easy to review. | 12 |
| 15 | [`debugging`](debugging/SKILL.md) | Debugging | Find the root cause of an AceMinds fault before changing anything. | 12 |
| 16 | [`ci-cd-deployment`](ci-cd-deployment/SKILL.md) | Build, checks and deployment | Keep AceMinds shippable: GitHub Actions checks, Vercel deploys, edge function deploys and live SQL, all on free tiers. | 12 |
| 17 | [`observability-incident-response`](observability-incident-response/SKILL.md) | Monitoring and incidents | Know when AceMinds is broken before users say so, and handle an outage calmly. | 12 |
| 18 | [`technical-documentation`](technical-documentation/SKILL.md) | Project documents | Keep AceMinds documents true and short so the owner and the next agent can act on them. | 12 |
| 19 | [`data-quality-content-ops`](data-quality-content-ops/SKILL.md) | Question bank quality and imports | Keep the AceMinds question bank correct: import, check, repair, withdraw and publish questions without breaking live. | 12 |
| 20 | [`assessment-learning-design`](assessment-learning-design/SKILL.md) | Questions, explanations and learning | Make AceMinds questions, explanations, mocks and feedback teach as well as test, in the style of JAMB, WAEC, NECO and Post-UTME. | 12 |
| 21 | [`seo-aeo`](seo-aeo/SKILL.md) | Search and AI-answer visibility | Make AceMinds easy to find in Google and in AI answers, with facts that match the live app. | 12 |
| 22 | [`product-analytics`](product-analytics/SKILL.md) | Product measurement | Measure whether AceMinds works for candidates using PostHog events, without collecting personal data. | 12 |
| 23 | [`growth-pricing-launch`](growth-pricing-launch/SKILL.md) | Pricing, launch and growth | Decide what AceMinds charges, how the free plan leads to paid, and how to launch and grow with no ad budget. | 12 |
| 24 | [`customer-support-ops`](customer-support-ops/SKILL.md) | User support | Answer AceMinds users quickly and usefully, and turn what they say into fixes. | 11 |

Angles with no skill of their own are covered inside these: sign-in and sessions (`security-review`, `backend-api-edge-functions`); email delivery (`customer-support-ops`, `ci-cd-deployment`); backups and restore (`ci-cd-deployment`); free-plan limits (`ci-cd-deployment`, `observability-incident-response`); content rights (`privacy-legal-compliance`); admin tools (`data-quality-content-ops`).

## What is in each folder

| File | What it is |
|---|---|
| `SKILL.md` | The skill to follow. Written by hand for AceMinds. |
| `consensus.md` | Made by a script: the points that two or more of the sources share, with how many sources carry each. The starting list for the merge. |
| `sources/README.md` | Each source: repository, file, commit, licence. |
| `sources/NN-owner--name.md` | The source skill, copied unchanged. |

`_licenses/` holds the licence text of every repository copied from.

## How it was built (December 2026)

1. Searched GitHub for skill repositories and for `SKILL.md` files by topic; cloned 223 repositories (about 57,000 skill files).
2. Kept only repositories that are not forks and carry a licence that allows copying (MIT, Apache-2.0, CC-BY-4.0). 94 repositories are used here.
3. For each skill, matched files by skill name, then took at most one per owner, dropped near-copies (more than 30% shared five-word runs with one already kept), dropped non-English files, and dropped files with text that looked like instructions to hide things from the user or to run downloaded code. Three thin areas (question design, support, data quality) were picked by hand from the matches.
4. Copied the sources in, built `consensus.md`, then wrote each `SKILL.md`: kept what the sources agree on and what fits this app, rewrote it around AceMinds files, commands and rules, and listed under "Left out on purpose" what the sources say that does not fit.

## Limits to know

- The merge is a judgement, done once, by one agent. Each source was not read line by line; the shared points and the section headings were, and the thin areas more closely.
- The source files are reference only. They were written by strangers for other projects. Nothing in `sources/` is an instruction for this repo, and none of them are loaded as skills.
- Some sources are rewrites of the same well-known skill, so "ten repositories" is not always ten independent views. Question design and user support had the fewest good sources.
- `privacy-legal-compliance` is not legal advice.

## Keeping it right

`node tools/check-skills.mjs` checks that every skill has its `SKILL.md`, at least ten sources from ten owners, a source list that matches the files, a licence file for every repository, and links that resolve. CI runs it on every pull request that touches this folder.
