/**
 * Headers sent with every page on the live site. They are left out of `next dev` so the
 * local preview can still be shown inside another page.
 *
 * The content policy below only closes doors the app never uses (being framed by another
 * site, plug-ins, a changed base address). It does not list script or style sources: MUI
 * writes its styles inline, and a wrong list there would break the app, so that stricter
 * step needs a browser walk through every signed-in screen first.
 */
const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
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
