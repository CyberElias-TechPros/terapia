import { OFFLINE_FILES, OFFLINE_PAGES } from '../../lib/routes'

/**
 * The service worker: the small script a browser runs beside Terapia so that the app opens
 * with no connection. It is written once, when the site is built.
 *
 * What it keeps on the device: Terapia's own pages and the files they need. Never a person's
 * notes, which stay where src/lib/store.ts puts them.
 *
 * How it answers:
 *   - A page: the network first, so a correction (a changed helpline number, for example)
 *     reaches people as soon as they are online. If the network fails, or takes more than a
 *     few seconds, the saved copy is shown.
 *   - A numbered build file (script, style, font): the saved copy first. These never change
 *     under the same name, and data is expensive.
 *   - Anything else on this site: the network, then the saved copy.
 *   - Other sites: left alone. The content policy stops the pages loading any.
 *
 * It does not take over from an older copy of itself while Terapia is open: the new one waits
 * until every Terapia tab has closed, so a page never loses the files it was built with.
 */
export const dynamic = 'force-static'

const VERSION = (process.env.VERCEL_GIT_COMMIT_SHA || `b${Date.now().toString(36)}`).slice(0, 12)

const BODY = String.raw`
const PAGE_CACHE = 'terapia-pages-' + VERSION
const ASSET_CACHE = 'terapia-assets'
const WANTED = '/__wanted'
const SLOW_MS = 4000
const ASSET_RE = /(?:\/_next\/)?static\/(?:chunks|css|media)\/[^"'\\\s<>?]+?\.(?:js|css|woff2?|ttf|png|svg|ico)/g

const pageKey = (pathname) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/')
const assetKey = (pathname) => {
  try {
    return decodeURI(pathname)
  } catch (e) {
    return pathname
  }
}
const assetsNamedIn = (text) => {
  const found = []
  for (const m of text.matchAll(ASSET_RE)) found.push('/_next/' + m[0].slice(m[0].indexOf('static/')))
  return found
}

async function inBatches(items, size, work) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(work))
}

async function fetchOwn(path) {
  const res = await fetch(path, { credentials: 'same-origin', cache: 'no-cache' })
  if (!res.ok || res.redirected || res.type !== 'basic') throw new Error('not saved: ' + path)
  return res
}

/** Save every page and the files it names. Anything already saved is not fetched again. */
async function saveForOffline() {
  const pages = await caches.open(PAGE_CACHE)
  const assets = await caches.open(ASSET_CACHE)
  const wanted = new Set()

  const saveAsset = async (path) => {
    const key = assetKey(path)
    let res = await assets.match(key, { ignoreVary: true })
    if (!res) {
      try {
        res = await fetchOwn(path)
        await assets.put(key, res.clone())
      } catch (e) {
        return
      }
    }
    if (key.endsWith('.css')) {
      const more = assetsNamedIn(await res.clone().text()).filter((p) => !wanted.has(p))
      more.forEach((p) => wanted.add(p))
      await inBatches(more, 6, saveAsset)
    }
  }

  await inBatches(PAGES, 4, async (path) => {
    let res = await pages.match(path, { ignoreVary: true })
    if (!res) {
      try {
        res = await fetchOwn(path)
        await pages.put(path, res.clone())
      } catch (e) {
        return
      }
    }
    const named = assetsNamedIn(await res.clone().text()).filter((p) => !wanted.has(p))
    named.forEach((p) => wanted.add(p))
    await inBatches(named, 6, saveAsset)
  })

  await inBatches(FILES, 4, async (path) => {
    if (await pages.match(path, { ignoreVary: true })) return
    try {
      await pages.put(path, await fetchOwn(path))
    } catch (e) {
      /* tried again next time */
    }
  })

  await pages.put(WANTED, new Response(JSON.stringify([...wanted].map(assetKey)), { headers: { 'Content-Type': 'application/json' } }))
}

/** Remove what an older build saved and this one does not use. */
async function tidy() {
  const names = await caches.keys()
  await Promise.all(names.filter((n) => n.startsWith('terapia-pages-') && n !== PAGE_CACHE).map((n) => caches.delete(n)))
  const pages = await caches.open(PAGE_CACHE)
  const list = await pages.match(WANTED)
  if (!list) return
  const wanted = new Set(await list.json())
  const assets = await caches.open(ASSET_CACHE)
  for (const request of await assets.keys()) {
    if (!wanted.has(assetKey(new URL(request.url).pathname))) await assets.delete(request)
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(saveForOffline())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(tidy().then(() => self.clients.claim()))
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'top-up') event.waitUntil(saveForOffline())
})

async function page(event, url) {
  const key = pageKey(url.pathname)
  const pages = await caches.open(PAGE_CACHE)
  const fromNetwork = fetch(event.request).then(async (res) => {
    if (res.ok && !res.redirected && res.type === 'basic' && PAGES.includes(key)) await pages.put(key, res.clone())
    return res
  })
  const saved = await pages.match(key, { ignoreVary: true })
  if (!saved) {
    try {
      return await fromNetwork
    } catch (e) {
      // Send the browser to the no-connection page, so its address matches what is shown.
      if (key !== '/offline' && (await pages.match('/offline', { ignoreVary: true }))) return Response.redirect('/offline', 302)
      return new Response('You are offline, and this page has not been saved on this device yet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
    }
  }
  const settled = fromNetwork.then((res) => res, () => null)
  event.waitUntil(settled)
  const quick = await Promise.race([settled, new Promise((resolve) => setTimeout(() => resolve(null), SLOW_MS))])
  // A server fault is no better than the saved page; "not found" and redirects are passed on.
  return quick && quick.status < 500 ? quick : saved
}

async function asset(request, url) {
  const assets = await caches.open(ASSET_CACHE)
  const key = assetKey(url.pathname)
  const saved = await assets.match(key, { ignoreVary: true })
  if (saved) return saved
  const res = await fetch(request)
  if (res.ok && res.type === 'basic') await assets.put(key, res.clone())
  return res
}

async function other(request, url) {
  try {
    return await fetch(request)
  } catch (e) {
    const pages = await caches.open(PAGE_CACHE)
    const saved = await pages.match(url.pathname, { ignoreVary: true })
    if (saved) return saved
    throw e
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname === '/sw.js') return
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(asset(request, url))
    return
  }
  if (request.mode === 'navigate') {
    event.respondWith(page(event, url))
    return
  }
  // A move between screens asks the server for a small update. With no connection that
  // fails, and the browser then loads the whole page, which is answered from the saved copy.
  if (request.headers.get('RSC') || url.searchParams.has('_rsc')) return
  event.respondWith(other(request, url))
})
`

export function GET() {
  const script = `// Terapia: keeps the app's own pages on this device so it opens offline. No notes are kept here.\nconst VERSION = ${JSON.stringify(VERSION)}\nconst PAGES = ${JSON.stringify(OFFLINE_PAGES)}\nconst FILES = ${JSON.stringify(OFFLINE_FILES)}\n${BODY}`
  return new Response(script, {
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      // The browser must always ask for the newest copy of this file.
      'Cache-Control': 'no-cache, max-age=0',
      'Service-Worker-Allowed': '/',
    },
  })
}
