export const SITE_NAME = 'Terapia'
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://terapia.name.ng').replace(/\/+$/, '')

/**
 * Addresses Terapia was served from before it had its own domain. They still work, because a
 * person's notes are kept by the browser under the address they were written at: sending
 * these addresses straight on to the new one would leave those notes behind, out of reach.
 * Instead a strip on the old address says where Terapia now is and how to bring notes along.
 */
export const FORMER_HOSTS = ['terapia-web.vercel.app']

/** True when this page is being read at an old address and the site now lives elsewhere. */
export const isFormerAddress = (hostname: string): boolean => FORMER_HOSTS.includes(hostname) && new URL(SITE_URL).hostname !== hostname

export const TAGLINE = 'Understand yourself. Change your patterns. Build healthier habits.'
export const SUMMARY =
  'Terapia is a private, self-paced, Christian place to learn and practise Cognitive Behavioural Therapy (CBT) skills alongside Scripture: short lessons, thought records, grounding, a mood check-in and a journal.'

/**
 * Terapia is live (owner's decision, 15 December 2026): search engines may list it and no
 * page carries a preview notice. The lessons have not been reviewed by a clinician. The app
 * does not label them as drafts, and it must never say or imply that they were reviewed: the
 * About page says plainly that they were not, and a lesson names a reviewer only when its
 * `review` in src/lib/content.ts records one.
 *
 * Set NEXT_PUBLIC_TERAPIA_STAGE=preview for a test copy: it shows a notice on every page and
 * asks search engines to stay out.
 */
export const IS_LIVE = process.env.NEXT_PUBLIC_TERAPIA_STAGE !== 'preview'

/**
 * The name the owner gave Terapia's teaching voice. It labels the reflection beside each
 * passage of Scripture. It is the name of a voice: the About page says so, and nothing in the
 * app presents it as a clinician, a pastor or someone who replies.
 */
export const TEACHING_VOICE = 'Ellis Graham'

/** Versions of the wording a person agrees to. Change the version when the wording changes. */
export const CONSENT_VERSION = '2026-12-15'
