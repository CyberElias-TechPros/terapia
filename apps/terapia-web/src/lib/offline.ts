/**
 * Working without a connection.
 *
 * In a live build the browser keeps a copy of Terapia's own pages (never a person's notes) so
 * that lessons, exercises and crisis support open with no network. The copy is made by the
 * service worker served from /sw.js (src/app/sw.js/route.ts).
 */

/** Register the service worker. Only on a built site: `next dev` changes its files too often. */
export function startOfflineSupport() {
  if (process.env.NODE_ENV !== 'production') return
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  const register = () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        // Ask it to fetch anything that was missed last time (a weak signal, a closed tab).
        const worker = registration.active || registration.waiting || registration.installing
        worker?.postMessage({ type: 'top-up' })
      })
      .catch(() => {
        /* The app works without it; it only needs a connection. */
      })
  }
  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })
}

/**
 * Part of "Delete everything": remove the saved copy of the app's pages as well, so the
 * browser holds nothing of Terapia afterwards. The copy is made again on the next visit.
 */
export async function forgetThisDevice(): Promise<void> {
  try {
    if (typeof caches !== 'undefined') {
      const names = await caches.keys()
      await Promise.all(names.filter((n) => n.startsWith('terapia-')).map((n) => caches.delete(n)))
    }
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map((r) => r.unregister()))
    }
  } catch {
    /* Nothing was saved, or the browser would not say. The notes are gone either way. */
  }
}
