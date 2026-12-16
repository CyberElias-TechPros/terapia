import { expect } from '@playwright/test'

export const STORAGE_KEY = 'terapia.v1'

/** The state of someone who has been through the welcome steps and written nothing yet. */
export function freshState(patch = {}) {
  const at = new Date().toISOString()
  return {
    version: 1,
    profile: { displayName: 'Amaka', focus: [], createdAt: at },
    preferences: { reducedMotion: false, largeText: false },
    consents: ['age_18_plus', 'wellness_disclaimer', 'device_storage'].map((type, i) => ({ id: `c${i}`, type, version: 'test', grantedAt: at })),
    moods: [],
    thoughtRecords: [],
    journal: [],
    steps: [],
    problems: [],
    plan: { earlySigns: '', helps: '', worsens: '', contacts: [], moreHelp: '', updatedAt: null },
    lessonProgress: [],
    savedLessons: [],
    exerciseProgress: [],
    ...patch,
  }
}

/** Start inside the app without clicking through the welcome steps. Seeds once, so a reload keeps later changes. */
export async function enter(page, patch = {}) {
  await page.addInitScript(
    ([key, state]) => {
      if (sessionStorage.getItem('terapia.e2e.seeded')) return
      sessionStorage.setItem('terapia.e2e.seeded', '1')
      localStorage.setItem(key, JSON.stringify(state))
    },
    [STORAGE_KEY, freshState(patch)],
  )
}

export async function stored(page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), STORAGE_KEY)
}

/** Collect script errors and browser refusals so a test can assert the page was clean. */
export function watchErrors(page) {
  const errors = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    // The framework fetches linked pages ahead of time. When a test loads a new page, those
    // fetches are cut short and the framework logs it, then loads the page the plain way.
    // That is the test's doing, not a fault; being offline for real is covered in offline.spec.mjs.
    if (m.text().startsWith('Failed to fetch RSC payload')) return
    errors.push(`console: ${m.text()}`)
  })
  return errors
}

/**
 * Record every request the page makes. Terapia promises that nothing leaves the site, so a
 * test can assert that every address is on the site's own origin and that no request carries
 * a given piece of private text.
 */
export function watchRequests(page, baseURL) {
  const origin = new URL(baseURL).origin
  const seen = []
  page.on('request', (r) => seen.push({ url: r.url(), body: r.postData() || '' }))
  return {
    seen,
    offSite: () => seen.filter((r) => !r.url.startsWith(origin) && !r.url.startsWith('data:') && !r.url.startsWith('blob:')).map((r) => r.url),
    carrying: (text) => seen.filter((r) => r.url.includes(encodeURIComponent(text)) || r.url.includes(text) || r.body.includes(text)).map((r) => r.url),
  }
}

/** The page must not scroll sideways: the commonest fault on a 360 px phone. */
export async function expectNoSidewaysScroll(page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(extra, 'page is wider than the screen').toBeLessThanOrEqual(1)
}

export async function expectOneH1(page) {
  await expect(page.locator('h1')).toHaveCount(1)
}

/** Crisis support must be one tap away: a visible link in the bar at the top of the screen. */
export async function expectCrisisOneTapAway(page) {
  const link = page.locator('header').getByRole('link', { name: 'Crisis support' })
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute('href', '/crisis')
}
