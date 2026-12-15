---
name: roadmap-planning
description: Plan Terapia's work as outcomes in an order that puts safety and sign-off before reach, with exit checks, owners and named risks instead of invented dates. Use when making or changing the roadmap, deciding what comes next, or when a blocker moves.
---

# Roadmap planning

## When to use

- Starting a phase or finishing one.
- A blocker is cleared or a new one appears.
- A request arrives that is not on the roadmap.

## Where things are in Terapia

- The roadmap: `docs/16-terapia-roadmap.md`. The older week-by-week plan it replaces for Terapia: `docs/05-roadmap-and-milestones.md`.
- What exists: `docs/15-terapia-web-first-slice.md`. What is wanted: `docs/02-terapia-prd.md`.
- Three things only people can supply block release: clinical sign-off, legal review, and helplines rung.
- Which skill governs each kind of work: [`../README.md`](../README.md).

## Rules

1. Plan outcomes, not features. Each item says what will be true for a person or for the project when it is done.
2. Order by risk and dependency, not by what is fun to build. In Terapia: safety and sign-off, then privacy foundations, then reach, then money.
3. Use Now, Next, Later. Now is committed and small. Next is shaped. Later is a direction, not a promise.
4. No dates without a basis. Give a date only where a person has committed to one; otherwise give the order and the exit check.
5. Every item has an exit check someone can observe, an owner (agent, owner, or a named kind of professional), the skills that govern it, and what it waits on.
6. Separate what the agent can do alone from what needs a person. Work that waits on a person is started by asking that person, early.
7. Make each item small enough to finish and verify. A phase that cannot be checked is split.
8. Run a pre-mortem on each phase: assume it failed, list why, and add a safeguard or a check for the likeliest causes.
9. Keep a short list of decisions only the owner can make, each with a recommended default.
10. Say no in writing. Things not being done are listed with the reason, so they are not rediscovered as ideas.
11. A gate is a gate. Work past a gate does not start because the work before it is slow.
12. Update the roadmap when reality changes, in the same pull request as the change that moved it.

## Steps

1. List what exists, what is wanted and what blocks.
2. Group work into outcomes; order by risk and dependency.
3. For each: exit check, owner, skills, waits on.
4. Run the pre-mortem; add safeguards.
5. Write Now, Next, Later and the list of owner decisions.
6. Review at the end of each phase.

## Done means

- Every Now item has an exit check and an owner.
- Blocked items name who unblocks them and that person has been asked.
- The roadmap matches the repository on the day it is merged.

## Left out on purpose

- Scoring formulas (RICE, ICE, weighted matrices): the order here is set by safety gates and dependencies, not by a score.
- Quarterly OKRs, capacity planning and multi-team roadmaps: one owner, one agent, a few professionals.
- Gantt charts and week numbers: the old plan's weeks assumed a team that does not exist.
- Stakeholder roadmap presentations: the document is the presentation.

## Sources

Merged from 10 skills in 10 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Rules for all Terapia work are in [`../README.md`](../README.md).
