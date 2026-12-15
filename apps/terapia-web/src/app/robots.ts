import type { MetadataRoute } from 'next'
import { IS_LIVE, SITE_URL } from '../lib/site'

const PRIVATE = ['/today', '/learn', '/thought-records', '/journal', '/mood', '/settings', '/welcome']

export default function robots(): MetadataRoute.Robots {
  // Until the lessons are clinically reviewed, ask every crawler to stay out (src/lib/site.ts).
  if (!IS_LIVE) return { rules: [{ userAgent: '*', disallow: '/' }] }
  return { rules: [{ userAgent: '*', allow: '/', disallow: PRIVATE }], sitemap: `${SITE_URL}/sitemap.xml` }
}
