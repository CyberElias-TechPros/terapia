import { test, expect } from '@playwright/test'
import { STORAGE_KEY, expectCrisisOneTapAway, expectNoSidewaysScroll, expectOneH1, stored, watchErrors, watchRequests } from './helpers.mjs'

const PUBLIC_PAGES = ['/', '/about', '/privacy', '/terms', '/help', '/crisis', '/offline', '/welcome', '/exercises/grounding', '/exercises/breathing']

test.describe('public pages', () => {
  for (const path of PUBLIC_PAGES) {
    test(`${path} has one heading, fits the screen, loads nothing from elsewhere and keeps crisis support one tap away`, async ({ page, baseURL }) => {
      const errors = watchErrors(page)
      const requests = watchRequests(page, baseURL)
      const response = await page.goto(path, { waitUntil: 'networkidle' })
      expect(response.status()).toBe(200)
      await expectOneH1(page)
      await expectNoSidewaysScroll(page)
      await expectCrisisOneTapAway(page)
      await expect(page.locator('#main')).toHaveCount(1)
      expect(requests.offSite(), 'requests to another site').toEqual([])
      expect(errors, 'script errors or browser refusals').toEqual([])
    })
  }

  test('the landing page says what Terapia is not and starts the welcome steps', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('A quiet place')
    // A person should know it is Christian before they begin.
    await expect(page.locator('main')).toContainText('Christian CBT self-help')
    await expect(page.getByRole('heading', { name: 'What Terapia is not' })).toBeVisible()
    await expect(page.getByText('It is not an emergency service.')).toBeVisible()
    await page.locator('main').getByRole('link', { name: 'Begin', exact: true }).click()
    await expect(page).toHaveURL(/\/welcome$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Before you begin' })).toBeVisible()
  })

  test('live: no preview notice, search engines may list the public pages, and review is never claimed', async ({ page, request }) => {
    await page.goto('/')
    await expect(page.getByText('Preview.')).toHaveCount(0)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^index, follow$/)
    const robots = await (await request.get('/robots.txt')).text()
    expect(robots).toMatch(/Allow: \/\s*$/m)
    // The private screens stay out of search engines.
    for (const path of ['/today', '/learn', '/tools', '/thought-records', '/steps', '/problems', '/plan', '/journal', '/mood', '/settings', '/offline']) expect(robots).toContain(`Disallow: ${path}`)
    const sitemap = await (await request.get('/sitemap.xml')).text()
    for (const path of ['/terms', '/help', '/crisis']) expect(sitemap).toContain(`${path}</loc>`)
    for (const path of ['/today', '/plan', '/steps', '/offline']) expect(sitemap).not.toContain(`${path}</loc>`)
    expect(robots).not.toMatch(/Disallow: \/\s*$/m)
    // The lessons are unreviewed, and the About page says so in plain words.
    await page.goto('/about')
    await expect(page.getByText('A clinician has not reviewed them.')).toBeVisible()
    await expect(page.getByText(/has been reviewed by/)).toHaveCount(0)
  })

  test('security headers: nothing may be loaded from, or sent to, another site', async ({ request }) => {
    const response = await request.get('/')
    const h = response.headers()
    const policy = h['content-security-policy'] || ''
    for (const part of ["default-src 'self'", "connect-src 'self'", "font-src 'self'", "frame-src 'none'", "object-src 'none'", "frame-ancestors 'self'", "form-action 'self'", "worker-src 'self'"]) {
      expect(policy, `content policy should contain ${part}`).toContain(part)
    }
    expect(policy).not.toMatch(/https?:\/\//)
    expect(h['referrer-policy']).toBe('no-referrer')
    expect(h['x-content-type-options']).toBe('nosniff')
    expect(h['strict-transport-security']).toContain('max-age=')
    expect(h['x-powered-by']).toBeUndefined()
  })

  test('a page that does not exist says so and still offers crisis support', async ({ page }) => {
    const response = await page.goto('/no-such-page')
    expect(response.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1, name: 'This page is not here' })).toBeVisible()
    await expectCrisisOneTapAway(page)
  })
})

test.describe('crisis support', () => {
  test('is one tap from the landing page, needs no sign-up, and gives working contacts', async ({ page }) => {
    await page.goto('/')
    await page.locator('header').getByRole('link', { name: 'Crisis support' }).click()
    await expect(page).toHaveURL(/\/crisis$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('You do not have to carry this alone')
    await expect(page.getByText('Terapia is not monitored.')).toBeVisible()

    await expect(page.getByRole('link', { name: 'Call 112' })).toHaveAttribute('href', 'tel:112')
    await expect(page.getByRole('link', { name: 'Call 0800 078 7746' })).toHaveAttribute('href', 'tel:+2348000787746')
    await expect(page.getByRole('link', { name: 'Message MANI on WhatsApp' })).toHaveAttribute('href', 'https://wa.me/2349168417413')
    await expect(page.getByText(/last compared with each organisation’s own website on \d+ \w+ \d{4}/)).toBeVisible()

    // Nothing was stored just by opening the page.
    expect(await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY)).toBeNull()
  })

  test('works with scripts switched off', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/crisis')
    await expect(page.getByRole('link', { name: 'Call 112' })).toHaveAttribute('href', 'tel:112')
    await expect(page.getByRole('link', { name: 'Call 0800 078 7746' })).toBeVisible()
    await context.close()
  })

  test('leads to grounding, which runs without the welcome steps and keeps nothing', async ({ page }) => {
    await page.goto('/crisis')
    await page.getByRole('link', { name: 'Open 5-4-3-2-1 grounding' }).click()
    await expect(page).toHaveURL(/\/exercises\/grounding$/)
    await page.getByRole('button', { name: 'Begin' }).click()

    await expect(page.getByRole('heading', { level: 2 })).toContainText('five things you can see')
    await page.getByRole('button', { name: 'Thing 1 I can see' }).click()
    await page.getByRole('button', { name: 'Thing 2 I can see' }).click()
    await expect(page.getByText('2 of 5')).toBeVisible()

    for (const next of ['four things you can feel', 'three things you can hear', 'two things you can smell', 'one thing you can taste']) {
      await page.getByRole('button', { name: 'Next' }).click()
      await expect(page.getByRole('heading', { level: 2 })).toContainText(next)
    }
    await page.getByRole('button', { name: 'Finish' }).click()
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('You are here, in this moment.')
    await expect(page.getByRole('link', { name: 'Open crisis support' })).toBeVisible()
    expect(await stored(page)).toBeNull()
  })
})

test('paced breathing counts in for 4 and out for 6, and ends after the chosen time', async ({ page }) => {
  await page.clock.install()
  await page.goto('/exercises/breathing')
  await expect(page.getByText('Ready', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByText('Breathe in', { exact: true })).toBeVisible()
  await page.clock.runFor(5000)
  await expect(page.getByText('Breathe out', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(page.getByText('Paused', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Carry on' }).click()
  await page.clock.runFor(60000)
  await expect(page.getByText('Well done', { exact: true })).toBeVisible()
  await expect(page.getByText('That was 1 minute.')).toBeVisible()
  expect(await stored(page)).toBeNull()
})

test.describe('the private screens', () => {
  for (const path of ['/today', '/learn', '/learn/what-cbt-is', '/tools', '/thought-records', '/thought-records/write', '/steps', '/problems', '/problems/write', '/plan', '/journal', '/mood', '/settings']) {
    test(`${path} sends a newcomer to the welcome steps`, async ({ page }) => {
      await page.goto(path)
      await expect(page).toHaveURL(new RegExp(`/welcome\\?next=${encodeURIComponent(path).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`))
      await expect(page.getByRole('heading', { level: 1, name: 'Before you begin' })).toBeVisible()
    })
  }
})

test.describe('one address', () => {
  test('robots.txt, the sitemap and every page name the same address', async ({ page, request }) => {
    const robots = await (await request.get('/robots.txt')).text()
    const sitemapAddress = robots.match(/^Sitemap: (.+)$/m)[1].trim()
    const origin = new URL(sitemapAddress).origin
    expect(sitemapAddress).toBe(`${origin}/sitemap.xml`)
    const sitemap = await (await request.get('/sitemap.xml')).text()
    const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
    expect(listed.length).toBeGreaterThan(5)
    for (const address of listed) expect(new URL(address).origin).toBe(origin)
    for (const path of ['/', '/crisis', '/help']) {
      await page.goto(path)
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`^${origin.replace(/[.]/g, '\\.')}${path === '/' ? '/?' : path}$`))
    }
  })

  test('at an address Terapia used before, a strip says where it lives now and how to bring notes along', async ({ page, context, baseURL }) => {
    // Serve the built app under the old name. Notes are kept per address, so the old address
    // must keep working and must not simply send people on.
    await context.route('http://terapia-web.vercel.app/**', async (route) => {
      const url = new URL(route.request().url())
      const response = await route.fetch({ url: baseURL + url.pathname + url.search })
      await route.fulfill({ response })
    })
    await page.goto('http://terapia-web.vercel.app/crisis')
    const strip = page.getByRole('status').filter({ hasText: 'Terapia now lives at' })
    await expect(strip).toContainText('Notes written at this address stay at this address.')
    await expect(strip).toContainText('Download my data')
    const link = strip.getByRole('link')
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
    await expect(link).toHaveAttribute('href', new URL(canonical).origin)
    // The page itself still works here.
    await expect(page.locator('main a[href="tel:112"]')).toBeVisible()
    expect(new URL(page.url()).hostname).toBe('terapia-web.vercel.app')
  })

  test('at its own address there is no such strip', async ({ page }) => {
    await page.goto('/crisis')
    await expect(page.locator('main a[href="tel:112"]')).toBeVisible()
    await expect(page.getByText('Terapia now lives at')).toHaveCount(0)
  })
})
