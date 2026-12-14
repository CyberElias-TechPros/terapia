---
name: observability-incident-response
description: Know when AceMinds is broken before users say so, and handle an outage calmly. Use when adding a feature that can fail, wiring errors or alerts, or when live is down or wrong.
---

# Monitoring and incidents

## When to use

- Adding a flow that can fail without anyone noticing (payments, mock submit, sign-up email).
- Live is down, slow or wrong.
- After an incident, to write it up.

## Where things are in AceMinds

- Browser errors: Sentry via `apps/aceminds-web/src/lib/monitoring.ts` (`NEXT_PUBLIC_SENTRY_DSN`).
- Usage events: PostHog via `src/lib/analytics.ts`.
- Server side: Supabase function logs and database logs (dashboard, owner only). Deploy state: Vercel.
- Health queries: `supabase/aceminds/ops/launch-check.sql`. Admin view: `src/components/BankHealth.tsx`.
- Runbook: `docs/10-aceminds-operations-runbook.md`.

## Rules

1. Watch the user's journey, not the servers: can a candidate sign up, get a question, submit a mock, see a result, pay and get access.
2. For each journey track three things: how many, how many failed, how long.
3. Every error that reaches Sentry carries the action, the error code and the account id (a UUID). Never an email, a name, an answer or a token.
4. Send expected outcomes (limit reached, wrong password) as events, not errors. Alerts on noise get ignored.
5. Alert on what needs a person: sign-in failing, the function returning 5xx, payments confirmed by Paystack but not unlocked, zero questions served in an hour of daytime.
6. One free uptime check on the home page and one on a function health path is enough to start.
7. Incident steps, in order: confirm it is real; say how bad (all users, some, one); stop the harm (roll back the web deploy, turn off the broken entry point); tell users in plain words if they are affected; fix; check; write up.
8. Roll back first, find the cause second.
9. Keep a short timeline while it happens: time, what was seen, what was done.
10. The write-up blames no one: what happened, effect on users, cause, what caught it, what will stop it next time, who does that and by when.
11. Each cause that could come back gets a test or a check.
12. Free tiers have caps (Sentry events, PostHog events): sample or drop low-value events before the cap drops important ones.

## Steps

1. List the journeys the change touches.
2. Add the event and the error capture for each.
3. Decide whether any needs an alert.
4. Trigger a failure on purpose and see it arrive.
5. Add the failure to the runbook with the fix.

## Done means

- A forced failure showed up where expected.
- No personal data in what was sent.
- The runbook says what to do when it fires.

## Left out on purpose

- SLO error budgets with burn-rate alerts, distributed tracing, Prometheus/Grafana stacks, on-call rotas: too heavy for one owner and free tiers.
- Cross-cloud metrics and compliance monitoring.
- Sentry and PostHog event checks from the agent side still need the owner's go-ahead.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
