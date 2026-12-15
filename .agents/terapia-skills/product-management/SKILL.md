---
name: product-management
description: Turn a Terapia idea into a short written requirement with a clear user, clear limits and testable acceptance checks, and decide what to leave out. Use when a feature is new or vague, when two documents disagree, or when a request would add pressure, data collection or a clinical claim.
---

# Product decisions and requirements

## When to use

- A request names an outcome but not the behaviour ("make it more engaging").
- A change touches consent, private notes, crisis support, content status or money.
- The PRD, the roadmap and the app disagree.

## Where things are in Terapia

- Product intent: `docs/02-terapia-prd.md`. What is built: `docs/15-terapia-web-first-slice.md`. Order of work: `docs/16-terapia-roadmap.md`.
- Not built from the first-release list: accounts and sync, goals, clinical content screens, the mobile app.
- Users: an adult in Nigeria, often on a low-cost Android phone with metered data, often in a shared home, sometimes using the app while upset.
- Explicitly out of the first release (PRD section 11): chatbot, diagnosis, treatment claims, therapist portal, social features.

## Rules

1. Write the problem first: who has it, what they do today, what shows it is real. No solution yet.
2. One requirement, one page: problem, who it is for, what is in, what is out, user stories, acceptance checks, risks, open questions.
3. Every requirement answers five Terapia questions: Does it collect or move private data? Could it make someone feel worse? Does it press people to come back? Does it need clinical sign-off? Does it change what the app claims to be?
4. Success is never time in the app, days in a row or entries written. Use: can a person finish the task, do they say it helped, do they come back when they choose to.
5. Acceptance checks are things a test or a person can observe, written as given, when, then. Include the unhappy paths: no storage, offline, mid-exercise exit, large text.
6. A feature that could distress has its exit and its crisis route written into the requirement, not added later.
7. Prefer removing a step to adding a feature. The smallest version that helps one person is the first version.
8. If a request conflicts with a project-wide rule, say so and offer the nearest version that does not. Do not quietly build either.
9. Ask the owner only what you cannot find out. Offer a default with each question.
10. When documents disagree, the requirement says which one changes, and changes it in the same pull request.

## Steps

1. Read the PRD section and the current screen.
2. Write the problem and the user in two sentences each.
3. Answer the five Terapia questions.
4. Write stories and acceptance checks, including unhappy paths.
5. List what is out and why.
6. Get the owner's yes on the open questions before building.

## Done means

- A page exists that a different agent could build from.
- The five questions are answered in writing.
- Acceptance checks map to tests.

## Left out on purpose

- Market sizing, competitor matrices, personas with invented names, and investor-style value propositions: no data behind them yet.
- Engagement and retention targets, growth loops and North Star metrics built on usage: they conflict with the no-pressure rule.
- Multi-team release planning, RACI charts and stakeholder sign-off chains: one owner, one agent.
- Long architecture documents inside a requirement: architecture lives in `docs/03-technical-architecture.md`.

## Sources

Merged from 10 skills in 10 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Rules for all Terapia work are in [`../README.md`](../README.md).
