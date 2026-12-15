// Browser tests for the Terapia web app.
//
// The app keeps everything in the browser, so these tests need no secrets and no server
// besides the built app itself. They prove the screens, the flows between them, the privacy
// promises that can be checked from a browser (nothing leaves the site, export, delete) and
// that crisis support is one tap from every screen.
//
//   npm test                     build, serve on :5299, run phone, desktop and offline
//   BASE_URL=http://host:port    use a server that is already running (no build)
//   PW_CHROMIUM_PATH=/path       use this browser instead of Playwright's download
import { defineConfig } from '@playwright/test'

const PORT = 5299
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
    // Every test starts in a fresh browser. Without this, each one would also download the
    // whole app again for offline use. The "offline" project below is where that is tested.
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'phone', testIgnore: /offline\.spec/, use: { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true } },
    { name: 'desktop', testIgnore: /offline\.spec/, use: { viewport: { width: 1280, height: 800 } } },
    { name: 'offline', testMatch: /offline\.spec/, use: { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, serviceWorkers: 'allow' } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `npx next build && npx next start -p ${PORT}`,
        cwd: '..',
        url: baseURL,
        timeout: 300_000,
        reuseExistingServer: !process.env.CI,
        // The tests check the live site, which is what an unset stage builds.
        env: { NEXT_PUBLIC_TERAPIA_STAGE: '' },
      },
})
