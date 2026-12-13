// PostHog server client for the test scripts. Import `posthog` from here; it is built once per process.
// It is null when PostHog is not configured, so callers must guard: `posthog?.capture({ ... })`.
// These scripts are short-lived: call `await posthog?.shutdown(3000)` before exiting.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PostHog } from 'posthog-node'

// Node does not read .env on its own; load the one next to this file if there is one.
try {
  process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '.env'))
} catch {
  /* no .env file: fall back to the process environment */
}

const token = process.env.POSTHOG_PROJECT_TOKEN
const host = process.env.POSTHOG_HOST

function create() {
  if (!token) {
    console.warn(
      'POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_PROJECT_TOKEN is configured',
    )
    return null
  }
  return new PostHog(token, {
    host,
    enableExceptionAutocapture: true,
    // Native PostHog logs: only lines sent through `posthog.logger` are exported (console output is not).
    logs: { serviceName: 'aceminds-tests' },
    flushAt: 1,
    flushInterval: 0,
    requestTimeout: 2000,
    fetchRetryCount: 0,
  })
}

export const posthog = create()
