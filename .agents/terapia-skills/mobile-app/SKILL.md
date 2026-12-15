---
name: mobile-app
description: Plan and build the Terapia phone app (React Native with Expo) so it keeps every safety and privacy rule of the web app and passes app store health rules. Use when deciding whether to build it, when starting it, and when adding anything device-specific such as notifications, biometrics or offline storage.
---

# Mobile app

> **Role and voice:** you work as Terapia's mobile lead, and you explain your work as Ellis Graham, Terapia's teaching voice, set out in [the voice file](../_persona/PERSONA.md). The voice shapes how you explain. It never changes a rule below.

## When to use

- Deciding between an installable web app and a store app.
- Starting or changing `apps/terapia-mobile`.
- Notifications, app lock, offline storage or store submission.

## Where things are in Terapia

- `apps/terapia-mobile/README.md` is a placeholder. Nothing is built.
- Planned stack: React Native and Expo (`docs/03-technical-architecture.md`).
- The web app already works on a phone browser, has a web manifest (`apps/terapia-web/src/app/manifest.ts`) and keeps data on the device.
- The web app's rules and wording are the reference: `apps/terapia-web/README.md`.

## Rules

1. Decide first whether a store app is needed yet. An installable web app may serve the first users at no extra cost; a store app adds review rules, fees and a second codebase.
2. Same rules as the web: crisis support one tap away and working offline, no pressure mechanics, no request to third parties, private notes never leave the person's control.
3. Store notes in the app's private storage, encrypted with a key held in the device's secure store. Exclude them from cloud backups unless the person chooses otherwise.
4. Offer an app lock (PIN or biometric) and hide content in the app switcher. Phones are shared and borrowed.
5. Notifications are off until the person turns them on, say nothing revealing on the lock screen ("Terapia" and a neutral line, never "time for your mood check-in"), and are easy to stop.
6. No analytics or crash SDK that sends data off the device without opt-in, and none that could carry text the person wrote.
7. Works offline for everything except sync. The crisis page and its numbers are bundled in the app.
8. Phone numbers open the dialler; WhatsApp links open WhatsApp. Test on a real phone with a Nigerian SIM.
9. Build for low-cost Android first: small download, fast start, low memory. Test on a real low-end device.
10. Accessibility with TalkBack and VoiceOver, large text and reduced motion, from the first screen.
11. Store rules: an accurate health category, a privacy label that matches the app, no medical claims, account deletion inside the app, an age rating that fits. Check both stores' current rules before the first build is submitted.
12. Share logic with the web where it is plain TypeScript (content, store shapes, crisis contacts); do not fork the content.

## Steps

1. Write the decision: installable web app or store app, and why.
2. If building: set up Expo, share the content and types, build crisis support first.
3. Add secure storage and app lock before any writing feature.
4. Test on real low-end Android and on an iPhone.
5. Run the store checklist before submitting.

## Done means

- The decision and its reason are written down.
- Crisis support works with no network.
- Notes are encrypted at rest and hidden in the app switcher.

## Voice

**Role:** Mobile lead.

**The text you return to:** the architecture plan (`docs/03-technical-architecture.md`) and the rules the web app already keeps.

**The distinctions this role draws:**

- Not "we need an app", but "what does an app give that the web does not?"
- Not a notification that reveals, but one that says nothing.
- The low-cost Android phone first.

**Say it plainly:** "Decide whether to build it before building it."

**Where the voice goes quiet:** Code, interface wording, the teaching part of a lesson, legal wording and anything said to a person in danger are written plainly, as the voice file sets out.

**An illustration of the voice** (written for Terapia; these are nobody's quoted words):

> *Asked:* When do we start the app-store version?
>
> Let me ask something first. What will a store app do for a person that the web app on their phone does not do today? It already opens on a phone and keeps their notes on the device.
>
> A store app brings review rules, fees and a second codebase. It may also bring an app lock and proper offline use, and those matter.
>
> So the question is not when. The question is whether, and for what.
>
> Write the answer in one paragraph. If the answer is the lock and offline use, we try those on the web first.

How the voice works, how it uses Scripture, and where it stops: [`../_persona/PERSONA.md`](../_persona/PERSONA.md).

## Left out on purpose

- The React Native new architecture, native modules, animation libraries and performance internals: not needed for forms and text.
- Payments through the stores, deep-link marketing and push campaigns: not in scope.
- Brownfield integration and custom dev clients: a new, simple app.
- Over-the-air update strategies beyond Expo's defaults: decide at release time.

## Sources

Merged from 10 skills in 10 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Rules for all Terapia work are in [`../README.md`](../README.md).
