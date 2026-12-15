---
name: crisis-safeguarding
description: Keep Terapia safe for someone in danger: crisis support one tap away, honest about not being monitored, with helpline contacts that have been checked. Use when changing the crisis page, any header or navigation, any exercise that can distress, any helpline contact, or anything that reads what a person wrote.
---

# Crisis support and safeguarding

> This skill does not replace a clinician. It tells an agent how to prepare work for one and what never to decide alone.

## When to use

- The crisis page, the header, the navigation or an exercise's exit changes.
- A helpline number, hours or contact method is added, changed or found not to work.
- A feature would read, scan or react to what a person wrote.

## Where things are in Terapia

- Contacts and the rules for changing them: `apps/terapia-web/src/lib/crisis.ts`. The page: `apps/terapia-web/src/views/Crisis.tsx`. The button in the bar at the top of every screen: `apps/terapia-web/src/components/Header.tsx`.
- Shown today: 112, SURPIN's toll-free line, MANI on WhatsApp, and Find A Helpline for other countries. How each was sourced is in `docs/15-terapia-web-first-slice.md`. Nobody has rung them yet.
- Tests that fail if crisis support is more than one tap away or needs scripts: `apps/terapia-web/e2e/tests/public.spec.mjs` and `apps/terapia-web/e2e/tests/app.spec.mjs`.
- Grounding and breathing work without the welcome steps and store nothing: `apps/terapia-web/src/views/Grounding.tsx`, `apps/terapia-web/src/views/Breathing.tsx`.

## Rules

1. Terapia is not an emergency service and nobody watches it. Say so plainly on the crisis page and never write anything that suggests a person is being looked after in real time.
2. Crisis support is one tap from every screen, free, with no sign-up, no consent step and no paywall, and it works with scripts off.
3. On the crisis page the way to reach a human comes first, above any explanation. Phone numbers are links that dial.
4. Show a contact only if the organisation publishes it on its own website. Record the date it was checked. State hours only if the organisation states them.
5. Someone rings or messages every contact before release and every three months, and records the date and what happened. A dead number is removed the same day.
6. Wording is calm and without judgement. No "commit suicide", no method details, no statistics, no promises ("everything will be fine"), no arguing with the person.
7. The app does not assess risk. No risk score, no questionnaire about suicidal thoughts, no "are you safe?" gate that decides what the person sees.
8. The app does not scan private writing for danger words. That would break the privacy promise and would miss most cases. If this is ever proposed it needs the clinician, the lawyer and the owner to agree first.
9. Any exercise that can stir distress has a visible way out to grounding and to crisis support, and leaving never loses work.
10. If a person tells support staff they are in danger, staff follow the written steps in `support-safeguarding`. An agent never improvises one.
11. A safety plan feature (warning signs, coping steps, people to call) may only be built to a clinician's design.
12. Outside Nigeria: say to call the local emergency number and link to an international directory. Do not list numbers for countries nobody has checked.

## Steps

1. Open the screen on a 360 px phone and count taps to the crisis page.
2. Read the crisis page as someone frightened and in a hurry: is the first thing a way to reach a person?
3. Check each contact against the organisation's own site and update the date in `apps/terapia-web/src/lib/crisis.ts`.
4. Run the browser tests; add one for any new screen.
5. Send changed crisis wording to the clinician before it ships as reviewed.

## Done means

- Crisis support is one tap away on every screen, proved by a test.
- Every contact has a source and a check date; the hand-over says whether anyone has rung it.
- No text claims monitoring, assessment or rescue.

## Left out on purpose

- Detecting crisis from what a person types, tiered responses, and alerting an emergency contact (most sources are written for AI chat): Terapia has no chat and does not read private notes.
- Clinician tools for suicide risk assessment and documentation: the app does not assess, and has no clinician users.
- US and UK numbers (988, 741741, 116 123): replaced by contacts checked for Nigeria.
- Automatic calls to emergency services or a named contact: not possible to do safely without accounts, consent and a clinical design.

## Sources

Merged from 9 skills in 9 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Rules for all Terapia work are in [`../README.md`](../README.md).
