/**
 * Headers sent with every page on the live site. They are left out of `next dev` so the
 * local preview can be shown inside another page.
 *
 * Terapia loads nothing from anywhere but itself: no analytics, no fonts from a font
 * service, no error reporter. The content policy says so in a form the browser enforces, so
 * a private note cannot be sent to another site even by mistake:
 *
 *   scripts   this site; inline (Next.js writes its page data inline)
 *   styles    this site; inline (MUI writes its styles inline)
 *   pictures  this site; data:
 *   requests  this site only
 *
 * `blob:` is not listed, yet "Download my data" still works: saving a file is not a load
 * the policy governs. The browser tests (e2e) check both the policy and the download.
 *
 * When accounts are added, the Supabase project address goes into connect-src here and
 * nowhere else. Do not add an analytics address without reading docs/02-terapia-prd.md §6.
 */
const basePolicy = ["frame-ancestors 'self'", "base-uri 'self'", "object-src 'none'"]

const fullPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  // The service worker that keeps the app's own pages on the device (src/app/sw.js/route.ts).
  "worker-src 'self'",
  "form-action 'self'",
  "frame-src 'none'",
  ...basePolicy,
]

// Vercel adds its own comment toolbar to preview builds, loaded from Vercel's addresses.
// Preview builds keep the short policy so the toolbar works; the live site gets the full one.
export const contentPolicy = (process.env.VERCEL_ENV === 'preview' ? basePolicy : fullPolicy).join('; ')

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  // Private pages: never tell another site which page a person came from.
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
  { key: 'Content-Security-Policy', value: contentPolicy },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    if (process.env.NODE_ENV !== 'production') return []
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default nextConfig
