// Error monitoring (Sentry, browser SDK) — optional.
//
// Loaded lazily and only when NEXT_PUBLIC_SENTRY_DSN is set, so it costs nothing until the
// operator opts in. Almost all AceMinds logic runs in the browser (the server only renders
// static pages), which is why the browser SDK is the right scope here; server-side build
// errors already fail the Vercel deployment visibly.
const DSN = process.env.NEXT_PUBLIC_SENTRY_DSN
const RELEASE = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA
const ENVIRONMENT = process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.NODE_ENV

export const monitoringEnabled = Boolean(DSN)

type SentryModule = typeof import('@sentry/browser')

let loading: Promise<SentryModule | null> | null = null

function load(): Promise<SentryModule | null> {
  if (!DSN || typeof window === 'undefined') return Promise.resolve(null)
  if (!loading) {
    loading = import('@sentry/browser')
      .then((Sentry) => {
        Sentry.init({
          dsn: DSN,
          release: RELEASE,
          environment: ENVIRONMENT,
          // Errors only: no tracing, no replay — keeps the payload and the quota small.
          tracesSampleRate: 0,
          sendDefaultPii: false,
          ignoreErrors: [
            'ResizeObserver loop limit exceeded',
            'ResizeObserver loop completed with undelivered notifications.',
          ],
        })
        return Sentry
      })
      .catch(() => null)
  }
  return loading
}

/** Installs the global error / unhandled-rejection handlers. Safe to call more than once. */
export function initMonitoring(): void {
  void load()
}

/** Report a handled error. `context` must not contain personal data. */
export function captureError(error: unknown, context?: Record<string, string | number | boolean | null>): void {
  if (!DSN) {
    if (process.env.NODE_ENV !== 'production') console.error('[captureError]', error, context ?? '')
    return
  }
  void load().then((Sentry) => {
    if (!Sentry) return
    Sentry.captureException(error, context ? { extra: context } : undefined)
  })
}

/** Attach the opaque account id to future reports (never an email or a name). */
export function setMonitoringUser(userId: string | null): void {
  if (!DSN) return
  void load().then((Sentry) => Sentry?.setUser(userId ? { id: userId } : null))
}
