# For AI agents working in this repository

Start with [`.agents/skills/README.md`](.agents/skills/README.md). It holds the rules that apply to all work on AceMinds and 24 skills, one per kind of work (database, edge functions, payments, testing, question quality and so on). Open the skill that matches the task before changing anything.

What the app still lacks, in order: [`docs/12-aceminds-skills-and-gaps.md`](docs/12-aceminds-skills-and-gaps.md).

Checks to run before saying work is done:

| Changed | Run |
|---|---|
| `apps/aceminds-web/**` | `cd apps/aceminds-web && npx tsc --noEmit -p . && git checkout tsconfig.tsbuildinfo && npx next build` |
| `apps/aceminds-web/src/**` (screens, flows, headers) | `cd apps/aceminds-web/e2e && npm ci && npx playwright install chromium && npm test` — builds the app in demo mode and walks it on a phone and a desktop screen. Add a test for every new screen or flow |
| `supabase/aceminds/functions/**` | `cd supabase/aceminds && deno check functions/cbt/index.ts functions/paystack/index.ts`, then `cd tests && npm run test:edge` |
| `supabase/aceminds/migrations/**`, `ops/**` | `node tools/build-go-live.mjs --check`, then `cd supabase/aceminds/tests && npm test` |
| `.agents/skills/**` | `node tools/check-skills.mjs` |

Merging to `main` deploys the web app only. SQL on the live database and edge function deploys are done by the owner; list those steps in the pull request.
