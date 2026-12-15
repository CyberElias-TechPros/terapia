---
name: support-safeguarding
description: Answer Terapia users kindly and usefully, and know exactly what to do when a message shows someone may be in danger. Use when setting up the support address, writing reply templates or help pages, and when handling any message from a user.
---

# User support and safeguarding

> This skill does not replace training. The safeguarding procedure is agreed with a clinician, not written by an agent alone.

## When to use

- Setting up how users reach the project.
- Writing a reply template or a help page.
- A message arrives that mentions harm, hopelessness or abuse.

## Where things are in Terapia

- There is no support address, no help page and no written safeguarding procedure for Terapia yet.
- The crisis page that replies should point to: `apps/terapia-web/src/views/Crisis.tsx`, with contacts in `apps/terapia-web/src/lib/crisis.ts`.
- Operations requirement: support requests and incident management (`docs/02-terapia-prd.md` section 4.3).
- Support staff cannot see a user's notes, and must never ask for them.

## Rules

1. Say on the contact page and in the automatic reply that messages are not read at once, that this is not a crisis service, and where to get help now. Put the crisis contacts in that automatic reply.
2. A written safeguarding procedure, agreed with the clinician, exists before the support address is published. It says what to do when a message suggests risk to the person or to someone else, who is told, and what is recorded.
3. If a message suggests danger: reply promptly and plainly, with care, give the crisis contacts first, encourage reaching a person now, and follow the procedure. Do not counsel, assess, argue or promise.
4. Whoever reads support mail is trained in that procedure and has someone to talk to afterwards.
5. Never ask a user to send their notes, a screenshot of an entry or details of their mental health to solve a technical problem.
6. Support cannot see private notes and does not need to. If a fix seems to need them, the answer is download or delete in Settings.
7. Reply as a person, in plain words, without scripts that sound cheerful. Say what you can and cannot do.
8. Sort messages on arrival: possible risk first, then data rights (delete, export, consent), then cannot use the app, then everything else.
9. Requests about a person's data go to the procedure in `data-protection-officer` and are answered inside the legal time limit.
10. Keep support mail only as long as needed, and say how long. It may contain health details.
11. Do not give advice about a person's mental health, medicine or relationships. Point to professionals and to the lessons.
12. Turn repeated questions into fixes in the app first, and help pages second.

## Steps

1. Agree the safeguarding procedure with the clinician and write it down.
2. Set up the address, the automatic reply and the sorting order.
3. Write short templates: risk, delete my data, cannot open, lost my notes, is this therapy.
4. Review messages weekly for patterns and open fixes.
5. Review the procedure after any risk message.

## Done means

- A written safeguarding procedure exists and the person reading mail has read it.
- The automatic reply carries the crisis contacts and the not-monitored notice.
- No reply asks for private notes.

## Left out on purpose

- Ticket systems, SLA dashboards, satisfaction scores and chatbots: far more than a small inbox needs, and a bot must not answer someone in distress.
- Customer-success playbooks, upsell and renewal outreach: not appropriate here.
- Community moderation rules in detail: Terapia has no community features.
- Clinic-style enquiry handling, billing and appointment replies: there are no appointments.

## Sources

Merged from 10 skills in 10 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Rules for all Terapia work are in [`../README.md`](../README.md).
