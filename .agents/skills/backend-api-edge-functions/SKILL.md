---
name: backend-api-edge-functions
description: Build and change the AceMinds server code: the cbt and paystack Supabase Edge Functions (Deno, TypeScript). Use when adding an action, changing limits, marking, checkout or any request the browser makes.
---

# Edge functions and API

## When to use

- A new action or a change to an existing one in `cbt`.
- A change to limits, entitlements or marking.
- A new error the web app must show.

## Where things are in AceMinds

- `supabase/aceminds/functions/cbt/index.ts`: one function, actions `me`, `topics`, `answer`, `submit`, `stats`, `mistakes`, `report`, `checkout`. Daily limits live here.
- `supabase/aceminds/functions/paystack/index.ts`: webhook receiver, `verify_jwt = false`, checks `x-paystack-signature`.
- Each function is one file. Deploys ship a single file, so relative imports fail at boot: shared helpers are inlined on purpose.
- Browser client: `apps/aceminds-web/src/lib/cbt.ts`.
- Tests: `supabase/aceminds/tests/edge.mjs` runs both functions against the real schema (`npm run test:edge`). Type check: `deno check functions/cbt/index.ts functions/paystack/index.ts`.

## Rules

1. One error shape everywhere: `{ error: { code, message } }` with a correct status. `code` is a stable snake_case word the web app switches on; `message` is for people.
2. Status codes mean what they say: 400 bad input, 401 not signed in, 403 not allowed, 404 not found, 409 conflict (for example an open mock), 429 limit reached, 501 not configured, 5xx our fault.
3. Validate every input at the door: type, range, length, allowed values. Reject unknown actions.
4. Take the user from the verified token, never from the body. Check role and plan on the server for every action.
5. The client never sends an amount, a plan price, a score, or which answer is right. The server looks these up.
6. A new error code is not done until the web app shows a plain message for it.
7. Adding fields is fine; renaming or removing a field or a code is a breaking change and needs the web app changed in the same PR.
8. Writes that can be retried must be safe to repeat (same reference, same result).
9. Use the service-role key only inside the function and only for the rows the checked user may touch.
10. Read secrets from the environment; when one is missing, answer 501 with a clear code (as `checkout` does) instead of failing later.
11. Log the action, the user id and the error code. Never log tokens, answers keys in bulk, emails or payment payloads.
12. Set CORS headers on every response including errors and `OPTIONS`.
13. Keep work per request small: one round trip to the database where an RPC can do it.

## Steps

1. Write the request and response shape and the error codes first.
2. Add the test in `tests/edge.mjs`; see it fail.
3. Write the code; run `deno check` and `npm run test:edge`.
4. Add the web message for each new code.
5. Tell the owner the function must be redeployed; merging does not deploy it.

## Done means

- `deno check` and `npm run test:edge` pass.
- Every new code has a test and a web message.
- The hand-over says which function needs a redeploy.

## Left out on purpose

- URL versioning (`/v1/`), OpenAPI portals, HATEOAS, GraphQL: one private client, one function.
- Pagination standards, rate-limit headers and SDK design for outside developers: there are none.
- FastAPI, Express, NestJS and Spring examples.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
