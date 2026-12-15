---
name: data-protection-officer
description: Do the standing privacy work a data protection officer owns: the impact assessment, the record of what is held and why, requests from people about their data, retention, and breaches. Use before accounts or sync are built, when a person asks about their data, when a processor is added, and after any incident.
---

# Data protection officer duties

> This skill is not legal advice. It tells an agent what to prepare and what a Nigerian lawyer must confirm.

## When to use

- Planning anything that moves private notes off the device.
- A person asks to see, correct or delete their data, or withdraws consent.
- A new processor, a new country of storage, or a suspected leak.

## Where things are in Terapia

- No impact assessment, record of processing, breach plan or named officer exists for Terapia yet. `docs/03-technical-architecture.md` lists a privacy impact assessment as required.
- AceMinds has a breach plan that can be used as a pattern: `docs/13-aceminds-data-breach-plan.md`.
- What is held and where: `apps/terapia-web/src/lib/store.ts` today; `supabase/terapia/migrations` when accounts arrive.
- Download and delete as built: `apps/terapia-web/src/views/Settings.tsx`.

## Rules

1. A named person is answerable for Terapia's personal data before any of it leaves a device. Until then the owner holds the role. [confirm whether the law requires a formally designated officer]
2. Write the impact assessment before building accounts, not after. It describes what is collected, why each item is needed, who can read it, where it is stored, how long it is kept, what could go wrong for the person, and what reduces each risk.
3. Name the people most at risk: someone in distress, someone whose family or employer would react badly to their notes being seen, someone sharing a phone.
4. Score each risk before and after its safeguard. A risk that stays high is taken to the lawyer and, if the law requires, to the Commission before launch.
5. Keep a record of processing: each kind of data, purpose, lawful ground, storage place, processor, retention, and who has access. One table, kept current.
6. Requests are answered within the legal time limit (30 days in the sources: verify). Confirm the person is who they say using what the account already holds; do not ask for more identity documents than the data is worth.
7. Self-service first: download and delete in Settings should meet most requests without anyone reading the person's notes.
8. Retention is written and enforced by the system, not by memory: inactive accounts, deleted accounts, backups, support emails.
9. Each processor has a written agreement, a known storage region, and a deletion promise before it receives data.
10. A breach plan exists before it is needed: who decides, how to contain it, what is told to the people affected and the Commission, and within what time.
11. Review the assessment when anything material changes: new data, new processor, new feature that reads notes, an incident, a change in the law.

## Steps

1. Draw the data map: fields, where stored, who reads, where it travels.
2. Write or update the impact assessment and the record of processing.
3. Test download, delete and consent withdrawal end to end.
4. Check each processor's agreement and region.
5. Run a breach drill on paper once before launch.

## Done means

- An impact assessment and a record of processing exist and match the build.
- A request can be met through Settings, or by a written procedure, inside the time limit.
- A breach plan names a person, a time limit and a contact route.

## Left out on purpose

- GDPR article numbers, EU prior-consultation procedure and supervisory-authority forms: replaced by the Nigerian equivalents a lawyer confirms.
- Assessments for AI systems, biometrics, IoT and large-scale profiling: Terapia does none of these.
- Enterprise tooling for requests and consent registries: a table and Settings are enough at this size.
- Risk formulas with weighted scores: a simple low, medium, high with reasons is easier to keep honest.

## Sources

Merged from 10 skills in 10 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Rules for all Terapia work are in [`../README.md`](../README.md).
