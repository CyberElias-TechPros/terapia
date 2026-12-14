---
name: customer-support-ops
description: Answer AceMinds users quickly and usefully, and turn what they say into fixes. Use when writing help text, an FAQ answer, a support reply, a triage rule, or when deciding what to fix from user reports.
---

# User support

## When to use

- A user message, a question report or a payment complaint.
- Writing or changing help text or the FAQ.
- Deciding what feedback means for the roadmap.

## Where things are in AceMinds

- Contact: `support@aceminds.name.ng` (must be a working inbox before launch). FAQ: `HOME_FAQS` in `apps/aceminds-web/src/lib/site.ts`.
- Question reports: `cbt` action `report`, table `question_reports` (open, resolved, dismissed), worked in `src/views/Admin.tsx`.
- Self-service that exists: password reset, data download, account deletion, plan status in Settings.

## Rules

1. Sort every message by kind and urgency before answering: cannot sign in; paid but no access; wrong question or answer; how do I; idea; abuse.
2. Paid-but-no-access comes first. Check the transaction by reference, fix access, then find the cause.
3. Reply in the user's terms: what happened, what you did, what they should do now. One message that solves it beats three that ask questions.
4. Set times you can keep and state them: for example, payment problems the same day, the rest within two working days.
5. Never ask for a password or card details. Confirm the account by the email it was sent from.
6. Each question that comes twice becomes help text or an FAQ answer. Keep answers short and current; one answer per question.
7. Tag each message with its cause. Count the tags monthly. The top three are the roadmap.
8. A question report is acted on: checked, then fixed or withdrawn, then marked resolved. Thank the reporter where possible.
9. Use users' own words for labels and help text.
10. Many users are minors and many messages come from parents: be plain, patient and exact about money.
11. Refunds and exceptions follow a written rule set by the owner, applied the same way to everyone.
12. Watch early signs of leaving: signed up but never answered a question; hit the limit and did not return. A plain, optional nudge is fine; pressure is not.
13. Keep saved replies for the common cases and review them when the product changes.

## Steps

1. Classify the message.
2. Check the facts in the database or the dashboard before replying.
3. Solve it and reply plainly.
4. Record the cause tag.
5. If it is a repeat, update the FAQ or open a fix.

## Done means

- The user's problem is solved or they know exactly what happens next and when.
- The cause is recorded.
- Repeat questions were turned into help text.

## Left out on purpose

- Quarterly business reviews, account health scores, expansion and renewal playbooks (half the sources are business-to-business customer success): AceMinds users are individual students.
- Chatbots and paid help-desk tools: a shared inbox and saved replies are enough, and free.
- CRM mining and sales-call analysis.

## Sources

Merged from 11 skills in 11 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
