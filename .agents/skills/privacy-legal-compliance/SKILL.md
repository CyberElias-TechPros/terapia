---
name: privacy-legal-compliance
description: Keep AceMinds within Nigerian data-protection law and its own published terms, and keep the question bank's sources in order. Use when collecting a new kind of data, adding a third party, changing sign-up, payments, emails, analytics, or the privacy and terms pages, and when adding question sources.
---

# Privacy, terms and content rights

## When to use

- A new field, cookie, event or third-party service.
- A change to sign-up, account deletion, export or payments.
- New question content from a new source.

## Where things are in AceMinds

- Published texts: `apps/aceminds-web/src/views/Legal.tsx` (terms, privacy), `/sources` page, `docs/07-dataset-sources.md` (source ledger).
- The privacy text names the Nigeria Data Protection Act 2023 (NDPA) and the Nigeria Data Protection Commission. Many users are under 18.
- Users can already download their data and delete their account in `src/views/Settings.tsx`.
- Personal data held: name, email, exam choice, subjects, target score, attempts and results, payment records (no card data).
- Processors: Supabase (database, auth), Vercel (hosting), Paystack (payments), PostHog (usage), Sentry (errors), and the email sender.

## Rules

1. This skill is not legal advice. Flag anything uncertain for a Nigerian lawyer; say so in the hand-over.
2. Collect the least that the feature needs. A field with no use is removed.
3. Each kind of data has a written purpose and a lawful basis (contract for the account and payment, consent for optional things, legitimate interest for security), and the privacy page says so in plain words.
4. Children: the terms ask under-18s to use the service with a parent's or guardian's consent. Do not add advertising, profiling or marketing aimed at them. Any new feature that shares a child's data needs the owner's decision first.
5. The page must match the product. Adding a processor, a cookie or a data use means changing the privacy page in the same PR.
6. Rights must work, not just be listed: access and export, correction, deletion, objection. Test export and delete after any schema change that adds personal data.
7. Deletion removes or anonymises personal data everywhere it lives, except records the law requires be kept (payments), and the page says which.
8. Keep personal data out of logs, analytics, error reports and URLs. Use the account id.
9. Data leaves Nigeria to the processors above; the page says so. A new processor is checked for where it stores data and what it promises.
10. A breach plan exists before it is needed: who decides, how users are told, and the duty to tell the Commission within the time the Act sets (72 hours at last reading: verify).
11. Consent is asked plainly, can be refused without losing the core service, and is as easy to withdraw as to give.
12. Content rights: every question has a recorded source and a basis for use. Exam bodies' names are used to describe, never to suggest approval. Take down on a credible complaint and record it.
13. Prices, period, no-renewal and refund terms are stated before payment and match the terms page.

## Steps

1. List the personal data the change touches and why.
2. Check the privacy and terms text against the new behaviour.
3. Check export and delete still cover it.
4. Check logs, events and error reports for leaks.
5. Write what a lawyer should confirm.

## Done means

- The published text and the product agree on the changed point.
- Export and delete were run after the change.
- Open legal questions are listed for the owner.

## Left out on purpose

- GDPR Article 30 registers, EU representatives, DPIA templates, UK DPA schedules, CCPA and HIPAA (nearly all sources are EU or US): the governing law here is the NDPA. The shared principles were kept; the EU paperwork was not.
- Cookie-banner tooling: only needed if non-essential cookies are used; check before adding any.
- Enterprise compliance frameworks (SOC 2, ISO 27001).

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
