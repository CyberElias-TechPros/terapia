# For AI agents working in this repository

This repository holds two separate products. Find out which one the task is about, then start with that product's skills library. The two share no rules, no database and no brand.

| Product | What it is | Start here | What it still lacks |
|---|---|---|---|
| **AceMinds** | Exam practice (JAMB, WAEC, NECO, Post-UTME) | [`.agents/skills/README.md`](.agents/skills/README.md): rules for all AceMinds work and 24 skills | [`docs/12-aceminds-skills-and-gaps.md`](docs/12-aceminds-skills-and-gaps.md) |
| **Terapia** | Christian, faith-based CBT self-help for adults | [`.agents/terapia-skills/README.md`](.agents/terapia-skills/README.md): rules for all Terapia work and 25 skills | [`docs/16-terapia-roadmap.md`](docs/16-terapia-roadmap.md) |

Open the skill that matches the task before changing anything. On Terapia, clinical, crisis and legal work is prepared by an agent and decided by a clinician or a lawyer; the skills say where to stop.

Terapia is live at <https://terapia-web.vercel.app> with its lessons not yet reviewed by a clinician (owner's decision, 15 December 2026). Never write, in the app or anywhere else, that a clinician has reviewed something when none has.

Terapia is Christian and faith-based: each lesson pairs a CBT skill with a passage of Scripture (quoted exactly, read in context, in five translations the reader chooses between: KJV, NKJV, NIV, NLT and MSG). Terapia's skills also set a role and a voice, described in [`.agents/terapia-skills/_persona/PERSONA.md`](.agents/terapia-skills/_persona/PERSONA.md): the mannerisms of a Christian Bible teacher, under the name the owner gave the voice, Ellis Graham. It is an AI and says so if asked. Drop the voice for crisis support, interface wording, the teaching part of a lesson, legal wording and code. `node tools/terapia-persona-prompt.mjs <skill>` prints the system prompt for one role.

Checks to run before saying work is done:

| Changed | Run |
|---|---|
| `apps/aceminds-web/**` | `cd apps/aceminds-web && npx tsc --noEmit -p . && git checkout tsconfig.tsbuildinfo && npx next build` |
| `apps/aceminds-web/src/**` (screens, flows, headers) | `cd apps/aceminds-web/e2e && npm ci && npx playwright install chromium && npm test` — builds the app in demo mode and walks it on a phone and a desktop screen. Add a test for every new screen or flow |
| `supabase/aceminds/functions/**` | `cd supabase/aceminds && deno check functions/cbt/index.ts functions/paystack/index.ts`, then `cd tests && npm run test:edge` |
| `supabase/aceminds/migrations/**`, `ops/**` | `node tools/build-go-live.mjs --check`, then `cd supabase/aceminds/tests && npm test` |
| `apps/terapia-web/**` | `cd apps/terapia-web && npx tsc --noEmit -p . && npx next build`, then `cd e2e && npm ci && npx playwright install chromium && npm test` — builds the app as it is served live and walks it on a phone and a desktop screen. Add a test for every new screen or flow |
| `.agents/skills/**`, `.agents/terapia-skills/**` | `node tools/check-skills.mjs` |

Merging to `main` deploys the AceMinds web app only. Terapia has no hosting project yet. SQL on the live database and edge function deploys are done by the owner; list those steps in the pull request.
