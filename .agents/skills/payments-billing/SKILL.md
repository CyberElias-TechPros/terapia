---
name: payments-billing
description: Take one-off payments through Paystack and turn them into the right plan access, exactly once. Use for anything touching checkout, the Paystack webhook, plans, subscriptions rows or prices.
---

# Payments and plans (Paystack)

## When to use

- Changing checkout, the webhook, plan prices or what a plan unlocks.
- A payment that did not unlock access, or access without payment.
- Turning payments on.

## Where things are in AceMinds

- Checkout starts in `cbt` action `checkout` (answers 501 `payments_not_configured` until `PAYSTACK_SECRET_KEY` is set).
- Webhook: `supabase/aceminds/functions/paystack/index.ts` at `https://<project>.supabase.co/functions/v1/paystack`. Handles `charge.success` and `charge.failed`.
- Tables: `plans`, `subscriptions`, `payment_transactions` (migration `0003_billing.sql`).
- Plans shown to the public: `PLANS` in `apps/aceminds-web/src/lib/site.ts`. Free ₦0; Basic ₦1,500 for a month; Premium ₦10,000 for a year. One-off payments: nothing renews by itself.
- Web: `src/lib/billing.ts`, `src/views/Upgrade.tsx`.
- Paystack allows one webhook URL per business and mode. Replacing a URL another system uses stops that system's confirmations without warning.

## Rules

1. The server sets the amount from the plan row. The browser sends a plan id and nothing else about money.
2. Amounts are in kobo (naira x 100) as integers. Never use floats for money.
3. Create a unique reference per attempt, store the transaction as pending before sending the user to Paystack.
4. Give access only from the server: on `charge.success`, verify the signature (HMAC SHA-512 of the raw body with the secret key, header `x-paystack-signature`), then call Paystack's verify endpoint for the reference, then compare amount, currency and plan with the stored row.
5. Read the raw body before parsing JSON. A parsed and re-serialised body will not match the signature.
6. Handle each reference once. A repeat event returns 200 and changes nothing.
7. Answer the webhook fast with 200 once the event is stored or known; Paystack retries on anything else.
8. Never give access from the browser's return page. The return page asks the server for the state and waits.
9. Extend from the later of now and the current end date, so paying early does not lose days.
10. Keep only what is needed from the payload (reference, amount, status, channel, paid time). Do not store card details or reusable authorisation codes.
11. Test keys and live keys never mix. The mode is decided by the secret in the function, not by a flag in the browser.
12. Write down the refund and failed-payment steps before the first live payment, and make the price, period and no-renewal rule plain on the page before the pay button.
13. Reconcile: a daily check that every successful Paystack reference has one active period, and every active paid period has one successful reference.

## Steps

1. Read the plan and transaction rows involved.
2. Write the test in `tests/edge.mjs`: success, repeat, wrong amount, bad signature, failed charge.
3. Change the code; run `npm run test:edge`.
4. Check the page copy against `site.ts`.
5. Before live: one real payment on the cheapest plan, then check the row, the access and the receipt email.

## Done means

- Bad signature, repeat event and wrong amount are each proven by a test to give no access.
- No amount comes from the client.
- The hand-over says what was tested with test keys and what still needs a real payment.

## Left out on purpose

- Stripe subscriptions, proration, customer portal, tax and metered billing (most sources are Stripe): AceMinds sells fixed periods with one-off payments.
- PCI scope work: card data never touches AceMinds; Paystack's page takes it.
- Multi-currency and marketplace payouts.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
