---
name: assessment-learning-design
description: Make AceMinds questions, explanations, mocks and feedback teach as well as test, in the style of JAMB, WAEC, NECO and Post-UTME. Use when writing or editing a question, an explanation or a marking guide, shaping a mock, or designing how results and weak topics are shown.
---

# Questions, explanations and learning

## When to use

- Writing or fixing a question, its options, explanation or theory guide.
- Building or changing a mock template.
- Designing feedback: results, mistakes, weak topics.

## Where things are in AceMinds

- Questions and options: `questions`, `question_options`; theory guides and attempts: `theory_attempts`, `src/components/TheorySession.tsx`.
- Mocks: `mock_templates`, `mock_sections`, `src/views/MockExam.tsx`. Mistakes: `src/views/Mistakes.tsx`. Progress: `src/views/Progress.tsx`.
- Exam types in `src/lib/store.ts`: `utme` (JAMB), `ssce` (WAEC), `neco-ssce`, `postutme`, `university`.
- Known gaps: 354 theory questions without a guide; some stems carry "[N marks]"; some cloze passages do not show the gap; some questions need a picture that is missing.

## Rules

1. Each question tests one point from the syllabus topic it is filed under, at a stated difficulty.
2. The stem is a complete question that can be answered without reading the options. Plain words; no trick wording; negative words ("NOT", "EXCEPT") in capitals and used rarely.
3. Exactly one best answer. Options are similar in length and form, in a sensible order, with no "all of the above" or "none of the above".
4. Wrong options come from real mistakes candidates make (a sign error, a unit slip, a common misreading). A wrong option nobody would pick tests nothing.
5. Nothing in the wording gives the answer away: no grammar clue, no longest-is-right pattern, no repeated key word.
6. Every question has an explanation: why the right answer is right, and where each tempting wrong answer goes wrong. Worked steps for calculations. Short.
7. Theory questions have a marking guide with the points that earn marks. An examiner's comment alone is not a guide.
8. Match the exam: number of options, sections, subjects per paper, timing and marking as the real body sets them. State the source year where known.
9. Mix the levels: recall, understanding, application. Past questions lean on recall; say so rather than pretend.
10. Feedback right after an answer in practice; after submission in a mock, as in the real exam.
11. Show weak topics from enough attempts to mean something, and point to the next action (practise this topic), not just a score.
12. Bring missed questions back later. Spacing and retrieval beat re-reading.
13. Speak to effort and method, not ability. No shaming on a low score.
14. Check questions with data once there are attempts: an item nearly everyone gets right or wrong, or that strong candidates miss more than weak ones, is probably faulty.
15. Do not copy from a source without the right to use it; record the source.

## Steps

1. Name the topic, the point tested and the difficulty.
2. Write the stem, then the right answer, then the wrong options from named mistakes.
3. Write the explanation or marking guide.
4. Have a second pass check the key by solving it cold.
5. File it with source, exam type and year; run the bank checks.

## Done means

- The key was checked by working the question, not by trusting the source.
- There is an explanation or a guide.
- Each wrong option has a reason to be there.

## Left out on purpose

- Course and curriculum design with modules and timelines: the syllabus is set by the exam bodies.
- Flashcard-tool specifics and certification-study scripts.
- AI tutoring chat: it would need a paid model at run time, which breaks the zero-cost rule.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).
