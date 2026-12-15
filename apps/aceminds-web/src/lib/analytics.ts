// Product analytics (PostHog) — optional and privacy-first.
//
// Nothing loads unless NEXT_PUBLIC_POSTHOG_KEY is set, so the bundle and the network stay
// clean in development, in demo mode and until the operator opts in. When enabled:
//   - no autocapture, no session recording, no cookies (localStorage persistence only)
//   - users are identified by their opaque account id — never by name or email
//   - event properties must stay free of personal data (see `track` callers)
import type { PostHog } from 'posthog-js'

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com'

/** The launch funnel (docs/09 §G2). Add new names here so typos fail the build. */
export type AnalyticsEvent =
  | 'signup'
  | 'onboarding_complete'
  | 'practice_start'
  | 'practice_complete'
  | 'theory_start'
  | 'theory_complete'
  | 'mock_start'
  | 'mock_complete'
  | 'results_view'
  | 'upgrade_view'
  | 'checkout_start'
  | 'pay_success'
  | 'quota_blocked'
  | 'mistakes_view'
  | 'mistakes_retry' // pressed a "drill my mistakes" button; `scope` is 'all' or a subject code
  | 'calculator_open'
  | 'result_shared' // pressed "Share my score"; `how` is 'sheet' or 'copy'. The score itself is not sent

type Props = Record<string, string | number | boolean | null | undefined>

export const analyticsEnabled = Boolean(KEY)

let client: PostHog | null = null
let loading: Promise<PostHog | null> | null = null
const queue: ((ph: PostHog) => void)[] = []

function load(): Promise<PostHog | null> {
  if (!KEY || typeof window === 'undefined') return Promise.resolve(null)
  if (!loading) {
    loading = import('posthog-js')
      .then(({ default: posthog }) => {
        posthog.init(KEY, {
          api_host: HOST,
          autocapture: false,
          capture_pageview: false, // sent manually on client-side route changes
          capture_pageleave: false,
          disable_session_recording: true,
          persistence: 'localStorage',
          person_profiles: 'identified_only',
          respect_dnt: true,
        })
        client = posthog
        for (const fn of queue.splice(0)) fn(posthog)
        return posthog
      })
      .catch(() => null) // an ad-blocker or offline device must never break the app
  }
  return loading
}

function run(fn: (ph: PostHog) => void): void {
  if (!KEY || typeof window === 'undefined') return
  if (client) {
    fn(client)
    return
  }
  queue.push(fn)
  void load()
}

export function initAnalytics(): void {
  void load()
}

export function track(event: AnalyticsEvent, props?: Props): void {
  run((ph) => ph.capture(event, props))
}

export function trackPageview(path: string): void {
  // Result ids are per-user — collapse them so paths stay low-cardinality and non-identifying.
  const clean = path.replace(/^\/results\/[^/]+/, '/results/[id]')
  run((ph) => ph.capture('$pageview', { $current_url: `${window.location.origin}${clean}` }))
}

/** Tie events to the account id (a UUID). Never pass an email or a name here. */
export function identify(userId: string | null): void {
  run((ph) => {
    if (userId) ph.identify(userId)
    else ph.reset()
  })
}
