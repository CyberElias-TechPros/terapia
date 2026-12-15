import http from 'node:http'
import { test, expect } from '@playwright/test'
import { enter, expectCrisisOneTapAway, stored, watchErrors } from './helpers.mjs'

// These tests run with the service worker allowed (see playwright.config.mjs). The first
// visit downloads the app's own pages; after that the network is taken away.
//
// "Offline" has to be real. The browser's own offline switch does not stop the requests a
// service worker makes, so a test that relied on it would pass with the network still there.
// Instead the browser reaches the app through a small relay, and going offline closes it:
// after that nothing, from the page or from the worker, can reach the server.

async function startRelay(target) {
  const sockets = new Set()
  const server = http.createServer((req, res) => {
    const up = http.request(target + req.url, { method: req.method, headers: { ...req.headers, host: new URL(target).host } }, (r) => {
      res.writeHead(r.statusCode, r.headers)
      r.pipe(res)
    })
    up.on('error', () => res.destroy())
    req.pipe(up)
  })
  server.on('connection', (s) => {
    sockets.add(s)
    s.on('close', () => sockets.delete(s))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    stop: () =>
      new Promise((resolve) => {
        for (const s of sockets) s.destroy()
        server.close(() => resolve())
      }),
  }
}

let relay
test.beforeEach(async ({ baseURL }) => {
  relay = await startRelay(baseURL)
})
test.afterEach(async () => {
  await relay.stop()
})

const at = (path) => relay.origin + path

async function goOffline(context) {
  await relay.stop()
  // So that the page itself also knows (navigator.onLine), as it would on a phone.
  await context.setOffline(true)
}

async function savedForOffline(page) {
  await page.goto(at('/'))
  await page.evaluate(() => navigator.serviceWorker.ready)
  // The worker has finished when the list of files it wanted has been written.
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const names = await caches.keys()
          const pages = names.find((n) => n.startsWith('terapia-pages-'))
          if (!pages) return false
          return Boolean(await (await caches.open(pages)).match('/__wanted'))
        }),
      { timeout: 60_000 },
    )
    .toBe(true)
}

test('the service worker is served fresh, lists crisis support first, and never mentions a note', async ({ request }) => {
  const res = await request.get('/sw.js')
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toContain('javascript')
  expect(res.headers()['cache-control']).toMatch(/no-cache|max-age=0/)
  const text = await res.text()
  const pages = JSON.parse(text.match(/const PAGES = (\[.*?\])\n/)[1])
  expect(pages[0]).toBe('/crisis')
  for (const p of ['/offline', '/today', '/learn/what-cbt-is', '/steps', '/problems/write', '/plan', '/exercises/grounding']) expect(pages).toContain(p)
  expect(text).not.toMatch(/localStorage|terapia\.v1/)
  expect(text).not.toContain('skipWaiting')
})

test('after one visit, the whole app opens with no connection, and notes are still saved', async ({ page, context }) => {
  test.setTimeout(180_000)
  const errors = watchErrors(page)
  await enter(page)
  await savedForOffline(page)
  await goOffline(context)

  await page.goto(at('/crisis'))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You do not have to carry this alone')
  await expect(page.locator('main a[href="tel:112"]')).toBeVisible()
  await expect(page.getByText('You are offline. Terapia still works, and your notes stay on this device.')).toBeVisible()

  for (const [path, heading] of [
    ['/today', 'Take a quiet moment, Amaka'],
    ['/learn', 'Learn'],
    ['/learn/looking-at-evidence', /.+/],
    ['/tools', 'Tools'],
    ['/thought-records/write', /.+/],
    ['/steps', 'Small steps'],
    ['/problems', 'Problem solving'],
    ['/plan', 'My plan for harder days'],
    ['/exercises/grounding', /grounding/i],
    ['/exercises/breathing', /breathing/i],
    ['/settings', 'Settings and privacy'],
    ['/help', 'How to use Terapia'],
  ]) {
    await page.goto(at(path))
    await expect(page.getByRole('heading', { level: 1 }), `${path} should open offline`).toHaveText(heading)
    await expectCrisisOneTapAway(page)
  }

  // Writing works offline, because notes never needed the network.
  await page.goto(at('/steps'))
  await page.getByLabel('What I will do').fill('OFFLINE-STEP water the plants')
  await page.getByRole('button', { name: 'Save this step' }).click()
  await expect(page.getByRole('list', { name: 'Steps you have planned' })).toContainText('OFFLINE-STEP')
  expect((await stored(page)).steps[0].what).toBe('OFFLINE-STEP water the plants')

  // The server really is out of reach.
  expect(await page.evaluate(() => fetch('/robots.txt?' + Date.now()).then(() => 'reached', () => 'unreachable'))).toBe('unreachable')

  // Moving between screens by tapping links works too.
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Journal' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Journal' })).toBeVisible()
  await page.locator('header').getByRole('link', { name: 'Crisis support' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You do not have to carry this alone')

  // The only errors allowed are the browser saying a request had no network.
  expect(errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch|Failed to load resource|ERR_FAILED/i.test(e))).toEqual([])
})

test('offline, an address that was never saved shows the no-connection page with the phone numbers', async ({ page, context }) => {
  test.setTimeout(120_000)
  await savedForOffline(page)
  await goOffline(context)
  await page.goto(at('/a-page-that-was-never-saved'))
  await expect(page).toHaveURL(/\/offline$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page is not saved on this device yet')
  await expect(page.locator('main a[href="tel:112"]')).toBeVisible()
})

test('delete everything also removes the copy of the app kept for offline use', async ({ page }) => {
  test.setTimeout(120_000)
  await enter(page)
  await savedForOffline(page)
  await page.goto(at('/settings'))
  await page.getByRole('button', { name: 'Delete everything' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click()
  await expect(page).toHaveURL(/\/$/)
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({})
  // The landing page that opens next may start a new copy; the old one, and the old worker, are gone.
  const left = await page.evaluate(async () => (await caches.keys()).filter((n) => n.startsWith('terapia-')).length)
  expect(left).toBeLessThanOrEqual(2)
})
