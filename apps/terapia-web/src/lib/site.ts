export const SITE_NAME = 'Terapia'
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://terapia.name.ng').replace(/\/+$/, '')
export const TAGLINE = 'Understand yourself. Change your patterns. Build healthier habits.'
export const SUMMARY =
  'Terapia is a private, self-paced, Christian place to learn and practise Cognitive Behavioural Therapy (CBT) skills alongside Scripture: short lessons, thought records, grounding, a mood check-in and a journal.'

/**
 * Terapia stays in "preview" until a qualified clinician has reviewed the lessons and
 * exercises (docs/02-terapia-prd.md §6 and §10). In preview the site asks search engines not
 * to list it and every page carries a notice. Set NEXT_PUBLIC_TERAPIA_STAGE=live only after
 * the review is signed off and the reviewer is named in src/lib/content.ts.
 */
export const IS_LIVE = process.env.NEXT_PUBLIC_TERAPIA_STAGE === 'live'

/**
 * The name the owner gave Terapia's teaching voice. It labels the reflection beside each
 * passage of Scripture. It is the name of a voice: the About page says so, and nothing in the
 * app presents it as a clinician, a pastor or someone who replies.
 */
export const TEACHING_VOICE = 'Ellis Graham'

/** Versions of the wording a person agrees to. Change the version when the wording changes. */
export const CONSENT_VERSION = '2026-12-15'
