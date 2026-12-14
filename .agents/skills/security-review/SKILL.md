---
name: security-review
description: Find and close security holes in AceMinds: auth, row-level security, edge functions, secrets, payments and the public key. Use before merging anything that touches auth, policies, functions, payments, admin tools or environment variables.
---

# Security review

## When to use

- A PR touches auth, RLS, an edge function, payment code, admin screens or CI.
- Before a launch step.
- After any report of odd access or a leaked value.

## Where things are in AceMinds

- The Supabase URL and publishable key are public by design. Everything they can reach must be safe for a stranger.
- Checks to run: `supabase/aceminds/ops/security-audit.sql` (on live, by the owner) and the same logic in `tests/run.mjs`.
- Secrets: `PAYSTACK_SECRET_KEY`, service-role key and `SITE_URL` live in Supabase function secrets; only `NEXT_PUBLIC_*` in Vercel.
- Admin access is by `user_roles`, checked in the database and the function; `src/components/Guard.tsx` only hides screens.

## Rules

1. Name what is worth stealing or breaking here: the answer key, paid access without paying, other users' attempts and emails, admin actions, the question bank itself.
2. For each, ask who could reach it with only the public key, with a normal account, and with a stolen session.
3. Authorise on the server for every request. A hidden button is not a control.
4. Check for direct object access: can user A read or change user B's session, result or subscription by changing an id?
5. No secret in the repo, in `NEXT_PUBLIC_*`, in logs or in an error message. Scan the diff and the history.
6. Validate input on the server; build SQL with parameters only; never render stored text as HTML.
7. Verify every webhook signature on the raw body, compare in constant time, and confirm the payment with the provider before giving access.
8. Limit what can be done in bulk: sign-up, sign-in, reset, question serving. Daily limits are also an anti-scraping control.
9. Keep auth settings tight: email confirmation on, redirect URLs limited to the real site, leaked-password check on where the plan allows.
10. Set security headers on the web app: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, frame protection.
11. Pin CI actions, give workflows the least permissions, and never print secrets in a job.
12. Check dependencies for known holes (`npm audit`) and do not add a package for a few lines of code.
13. Report each finding with: what, where, how to reproduce, how bad, and the fix. Rank by what an attacker gains.

## Steps

1. List what changed and which of the assets above it touches.
2. Read the code path from the request to the row.
3. Try the three attackers: stranger, normal user, stolen session.
4. Run the tests; add one for each hole found.
5. Write findings by rank; fix the high ones in the same PR.

## Done means

- Every finding has a test or a reproducible step.
- No high finding is left open without the owner knowing.
- What was not reviewed is listed.

## Left out on purpose

- STRIDE worksheets, ASVS scoring and compliance mapping: the short asset list above does the same job here.
- Cloud IAM, Kubernetes, container and smart-contract checks.
- Testing the live site with attack tools: not without the owner's written go-ahead.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
