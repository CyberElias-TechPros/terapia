---
name: payment-integration
description: Use when integrating a payment provider for checkout and payment confirmation, implementing a provider-agnostic flow with verified webhooks in sandbox mode.
---
# Payment Integration
Integrate checkout and payment confirmation against a payment provider using a provider-agnostic flow, driven by verified webhooks, in sandbox only.

## When to use
- Adding a checkout or payment-intent flow to the store.
- Confirming payments and reconciling them with orders.
- Handling payment lifecycle events (succeeded, failed, refunded).

## Inputs
- Provider sandbox API keys from env; the provider SDK or REST client.
- Order model and the pending/paid/failed states it supports.
- Supported currencies and amounts in minor units.

## Procedure
1. Abstract the provider behind a small interface so it can be swapped.
2. Create the charge/payment-intent server-side using the amount from the order, not the client.
3. Redirect or confirm client-side, but treat the client result as advisory only.
4. Confirm payment from a verified provider webhook (see webhook-engineering) and update the order.
5. Make handlers idempotent so duplicate events do not double-fulfill.
6. Test with the provider sandbox and official test cards; cover success, decline, and retry.

## Rules
- Honesty: never fabricate; build/test locally; report what was and wasn't verified.
- Secrets: never hard-code API keys/tokens; read from env; never commit, log, or screenshot them.
- Payments: SANDBOX/test mode and test cards ONLY; going live, changing payment settings, or issuing refunds is a paid, human-approved step (reference permissions-and-approval-policy). No real charges.
- Security: parameterized queries, input validation, least privilege, secure defaults by default.
- Approval: production changes / deploys with material impact stop for human approval.

## Output
- Payment integration code (provider adapter plus confirmation) and a short integration doc of tested cases.
