---
name: psychoeducation-writing
description: Write Terapia's lessons, exercise instructions and prompts so a tired adult on a phone understands them and is not made to feel worse. Use when drafting or editing a lesson, an exercise step, a journal prompt or a check-your-understanding question.
---

# Writing lessons and exercises

> This skill does not replace a clinician. It tells an agent how to prepare work for one and what never to decide alone.

## When to use

- A new lesson, or a change to one.
- Instructions for a thought record step, grounding, breathing or a new exercise.
- A journal prompt or a check question.

## Where things are in Terapia

- All lesson text: `apps/terapia-web/src/lib/content.ts` (five levels, nine lessons, each with blocks, a check and a review status). The reader: `apps/terapia-web/src/views/LessonReader.tsx`.
- Exercise wording lives in the screen files, for example `apps/terapia-web/src/views/ThoughtRecordFlow.tsx` and `apps/terapia-web/src/views/Grounding.tsx`.
- Curriculum outline (five levels, flexible order): `docs/02-terapia-prd.md` section 3.
- Everything written here is a draft until `clinical-governance` says otherwise.

## Rules

1. One idea per lesson, about five minutes to read. If it needs a second idea it is a second lesson.
2. Plain words, short sentences, the reading level of a newspaper. Name a technical term once, explain it, then use the everyday word.
3. Start from an everyday situation, then the idea, then one thing to try. Use examples from Nigerian daily life: work, school, family, money, traffic, church or mosque.
4. Normalise without minimising: "many people notice this" is fine; "everyone feels this, it is nothing" is not.
5. Describe, do not diagnose. "Thoughts like these are common when we are stressed", never "this means you have anxiety".
6. Say what the skill is for, what it is not for, and when to stop and get help from a person.
7. Offer, do not order. "You could try" and "if it helps"; no "you must", no "just", no "simply".
8. No promises of results, no timelines for feeling better, no before-and-after stories.
9. Numbers are whole and few. No research statistics unless the clinician asks for one and it has a source.
10. Check questions test the idea, are never scored, and their feedback teaches ("not quite, here is why"). Wrong answers are never shaming.
11. A journal prompt is one open question that can be answered in a sentence. Nothing that asks a person to relive the worst thing that happened to them.
12. Write the text so it can be translated later: no idioms that only work in English, no text inside pictures.

## Steps

1. Write the one idea in a sentence. If you cannot, the lesson is not ready.
2. Draft: situation, idea, try this, when to get help.
3. Read it aloud. Cut every sentence that explains what the last one already said.
4. Check each line against rules 4 to 8.
5. Add it to `apps/terapia-web/src/lib/content.ts` as a draft and send it for clinical review.

## Done means

- A person can say what the lesson was about after one reading.
- Nothing in it diagnoses, promises or orders.
- It is marked draft and is in the review queue.

## Left out on purpose

- Lesson plans with timings, class activities, standards mapping and grading (the teaching sources): there is no class and nothing is graded.
- Disease-specific patient education, medicine instructions and discharge teaching: outside scope.
- Long reference articles on conditions and therapy types: Terapia teaches skills, not a textbook.
- Readability formulas as a pass mark: use them as a hint; a person reading it aloud is the test.

## Sources

Merged from 10 skills in 10 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Rules for all Terapia work are in [`../README.md`](../README.md).
