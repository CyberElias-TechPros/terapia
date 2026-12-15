// Browser tests for the AceMinds web app.
//
// The app is built and served with NO Supabase variables, which puts it in demo mode: accounts
// and answers live in the browser, and questions come from the small sample bank in the code.
// So these tests need no secrets and touch no live data. They prove the screens and the flows
// between them; they do not prove the server (limits, marking, payments) — the edge-function
// and database tests in supabase/aceminds/tests do that.
//
//   npm test                     build, serve on :5199, run phone and desktop
//   BASE_URL=http://host:port    use a server that is already running (no build)
//   PW_CHROMIUM_PATH=/path       use this browser instead of Playwright's download
import { defineConfig } from '@playwright/test'

const PORT = 5199
const baseURL = process.env.BASE_URL || `http://127.0.0.1:${PORT}`
const executablePath = process.env.PW_CHROMIUM_PATH || undefined
const launchArgs = process.env.PW_CHROMIUM_ARGS ? process.env.PW_CHROMIUM_ARGS.split(' ') : []

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: { executablePath, args: launchArgs },
  },
  projects: [
    // The usual candidate: a small Android phone.
    { name: 'phone', use: { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `npx next build && npx next start -p ${PORT}`,
        cwd: '..',
        url: baseURL,
        timeout: 300_000,
        reuseExistingServer: !process.env.CI,
        // Demo mode: make sure no Supabase or analytics variable leaks in from the shell.
        env: {
          NEXT_PUBLIC_SUPABASE_URL: '',
          NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
          NEXT_PUBLIC_SENTRY_DSN: '',
          NEXT_PUBLIC_POSTHOG_KEY: '',
        },
      },
})
