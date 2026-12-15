/**
 * Headers sent with every page on the live site. They are left out of `next dev` so the
 * local preview can still be shown inside another page.
 *
 * The content policy lists where the app may load things from. It is checked by the
 * browser tests (apps/aceminds-web/e2e), which fail on any "Refused to …" message:
 *
 *   scripts   this site; inline (Next.js writes its page data inline); PostHog's own files
 *   styles    this site; inline (MUI writes its styles inline)
 *   pictures  this site; data: and blob:; the Supabase project (question pictures)
 *   requests  this site; the Supabase project; Sentry; PostHog
 *
 * Paying is a full-page move to Paystack and back, which a content policy does not limit.
 * To add a service, add its address here and run the browser tests.
 */
function originOf(value) {
  try {
    return value ? new URL(value).origin : ''
  } catch {
    return ''
  }
}

const supabaseOrigin = originOf(process.env.NEXT_PUBLIC_SUPABASE_URL)
const supabaseSocket = supabaseOrigin.replace(/^http/, 'ws')
const posthogOrigin = originOf(process.env.NEXT_PUBLIC_POSTHOG_HOST)
const POSTHOG = 'https://*.posthog.com'
const SENTRY = 'https://*.sentry.io'
const list = (...parts) => parts.filter(Boolean).join(' ')

// Doors the app never uses: being framed by another site, plug-ins, a changed base address.
const basePolicy = ["frame-ancestors 'self'", "base-uri 'self'", "object-src 'none'"]

const fullPolicy = [
  "default-src 'self'",
  list("script-src 'self' 'unsafe-inline'", POSTHOG, posthogOrigin),
  "style-src 'self' 'unsafe-inline'",
  list("img-src 'self' data: blob:", supabaseOrigin),
  "font-src 'self' data:",
  list("connect-src 'self'", supabaseOrigin, supabaseSocket, SENTRY, POSTHOG, posthogOrigin),
  "worker-src 'self' blob:",
  "manifest-src 'self'",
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
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
  { key: 'Content-Security-Policy', value: contentPolicy },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // WebP static imports from src/assets resolve through Next's asset loader.
  images: { unoptimized: true },
  async headers() {
    if (process.env.NODE_ENV !== 'production') return []
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default nextConfig
