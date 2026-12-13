// Small navigation helpers shared by the auth screens and the route guard.

/** Screens a signed-in learner should never be bounced back to after signing in. */
const AUTH_SCREENS = ['/login', '/register', '/reset']

/**
 * A `next` target is only honoured when it is a path inside this site. Anything else
 * (absolute URLs, `//host`, backslashes) is dropped so a crafted link cannot send a
 * learner to another site after they sign in.
 */
export function safeNext(raw: string | null | undefined): string | null {
  if (!raw) return null
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\') || /[\u0000-\u001f]/.test(raw)) return null
  const path = raw.split(/[?#]/)[0]
  if (path === '/' || AUTH_SCREENS.includes(path)) return null
  return raw
}

/** `/login`, carrying the page to return to when it is worth returning to. */
export function loginPathFor(current: string): string {
  const next = safeNext(current)
  return next && next !== '/dashboard' ? `/login?next=${encodeURIComponent(next)}` : '/login'
}

/** Read a query parameter in the browser (avoids `useSearchParams`, which forces a Suspense boundary). */
export function queryParam(name: string): string | null {
  if (typeof window === 'undefined') return null
  return new URLSearchParams(window.location.search).get(name)
}

/** Where a signed-in learner belongs: the page they asked for, else setup or the dashboard. */
export function homeFor(profile: { examType: string }, next?: string | null): string {
  if (!profile.examType) return '/onboarding'
  return safeNext(next) ?? '/dashboard'
}
