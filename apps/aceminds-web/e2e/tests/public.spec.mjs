import { test, expect } from '@playwright/test'
import { expectNoSidewaysScroll, expectOneH1, watchErrors } from './helpers.mjs'

const PUBLIC_PAGES = ['/', '/topics', '/topics/jamb', '/login', '/register', '/reset', '/terms', '/privacy', '/sources']

for (const path of PUBLIC_PAGES) {
  test(`public page ${path} renders cleanly`, async ({ page }) => {
    const errors = watchErrors(page)
    const res = await page.goto(path)
    expect(res.status()).toBe(200)
    await expectOneH1(page)
    await expect(page).toHaveTitle(/AceMinds/)
    await expectNoSidewaysScroll(page)
    expect(errors).toEqual([])
  })
}

test('home page states the plans and says nothing renews', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('₦1,500').first()).toBeVisible()
  await expect(page.getByText('₦10,000').first()).toBeVisible()
  await expect(page.getByText(/nothing renews by itself/i).first()).toBeVisible()
  await expect(page.getByText(/Early pricing/i)).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Start free/i }).first()).toHaveAttribute('href', '/register')
})

test('home page carries FAQ and app structured data that parse', async ({ page }) => {
  await page.goto('/')
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents()
  expect(blocks.length).toBeGreaterThan(0)
  const types = blocks.flatMap((b) => {
    const data = JSON.parse(b)
    return (Array.isArray(data) ? data : data['@graph'] ?? [data]).map((d) => d['@type'])
  })
  expect(types).toContain('FAQPage')
  expect(JSON.stringify(types)).not.toContain('AggregateRating')
})

test('crawler files answer', async ({ request }) => {
  const robots = await request.get('/robots.txt')
  expect(robots.status()).toBe(200)
  const text = await robots.text()
  expect(text).toContain('Sitemap:')
  expect(text).toContain('GPTBot')
  expect(text).toMatch(/Disallow: \/dashboard/)

  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.status()).toBe(200)
  expect(await sitemap.text()).toContain('<urlset')

  const llms = await request.get('/llms.txt')
  expect(llms.status()).toBe(200)
  expect(await llms.text()).toMatch(/^# AceMinds/)

  const manifest = await request.get('/manifest.webmanifest')
  expect(manifest.status()).toBe(200)
  expect((await manifest.json()).icons.length).toBeGreaterThan(0)
})

test('security headers are sent', async ({ request }) => {
  const h = (await request.get('/')).headers()
  expect(h['x-content-type-options']).toBe('nosniff')
  expect(h['x-frame-options']).toBe('SAMEORIGIN')
  expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(h['strict-transport-security']).toContain('max-age=')
  const policy = h['content-security-policy']
  for (const part of ["default-src 'self'", "frame-ancestors 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"]) {
    expect(policy).toContain(part)
  }
  // No blanket permission to load scripts from anywhere, and no eval.
  expect(policy).not.toMatch(/script-src[^;]*(\*\s|https:\s|'unsafe-eval')/)
  expect(h['x-powered-by']).toBeUndefined()
})

test('an unknown address gives a 404 page with a way home', async ({ page }) => {
  const res = await page.goto('/no-such-page')
  expect(res.status()).toBe(404)
  await expect(page.getByRole('link', { name: /home|start/i }).first()).toBeVisible()
})

test('an unknown topic code gives 404, not an empty page', async ({ request }) => {
  expect((await request.get('/topics/this-topic-does-not-exist')).status()).toBe(404)
})
