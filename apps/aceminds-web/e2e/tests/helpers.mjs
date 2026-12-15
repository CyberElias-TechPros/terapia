import { expect } from '@playwright/test'

/** A finished demo account, written straight into the browser, so a test can start signed in. */
export const DEMO_USER = {
  id: 'demo-e2e',
  email: 'ada@example.test',
  fullName: 'Ada Tester',
  examType: 'utme',
  subjects: ['eng', 'math', 'phy', 'chem'],
  targetScore: 280,
}
export const DEMO_PASSWORD = 'correct-horse-9'

/** Sign in without the form: seed the demo profile before any page script runs. */
export async function signIn(page, user = DEMO_USER) {
  await page.addInitScript(
    ([u, pw]) => {
      if (localStorage.getItem('aceminds.e2e.seeded')) return
      localStorage.setItem('aceminds.e2e.seeded', '1')
      localStorage.setItem('aceminds.demo.profile', JSON.stringify(u))
      localStorage.setItem('aceminds.demo.accounts', JSON.stringify({ [u.email]: u }))
      localStorage.setItem('aceminds.demo.passwords', JSON.stringify({ [u.email]: pw }))
    },
    [user, DEMO_PASSWORD],
  )
}

/** Collect script errors and failed requests so a test can assert the page was clean. */
export function watchErrors(page) {
  const errors = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`)
  })
  return errors
}

/** The page must not scroll sideways: the commonest fault on a 360 px phone. */
export async function expectNoSidewaysScroll(page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(extra, 'page is wider than the screen').toBeLessThanOrEqual(1)
}

export async function expectOneH1(page) {
  await expect(page.locator('h1')).toHaveCount(1)
}
