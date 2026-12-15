// PostHog server-side client (posthog-node), built once per process.
// Missing configuration never breaks the run: the client is simply null and a warning is
// written (outside production). Call sites use optional chaining: `posthog?.capture({ ... })`
// and `await posthog?.shutdown(3000)` before the process exits.
import { PostHog } from 'posthog-node'

const token = process.env.POSTHOG_PROJECT_TOKEN
const host = process.env.POSTHOG_HOST

function warnMissing(name) {
  if (process.env.NODE_ENV === 'production') return
  console.warn(
    `${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`,
  )
}

if (!token) warnMissing('POSTHOG_PROJECT_TOKEN')
if (!host) warnMissing('POSTHOG_HOST')

export const posthog =
  token && host
    ? new PostHog(token, {
        host,
        enableExceptionAutocapture: true,
        // Native PostHog Logs (OTLP under the hood, no OpenTelemetry packages). Only lines sent
        // through `posthog.logger` are exported; console output and other loggers are untouched.
        // To send more, route them into `posthog.logger` (e.g. wrap console.log/console.error).
        logs: { serviceName: 'aceminds-tests' },
      })
    : null
