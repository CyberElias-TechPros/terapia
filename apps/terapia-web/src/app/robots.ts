import type { MetadataRoute } from 'next'
import { IS_LIVE, SITE_URL } from '../lib/site'
import { PRIVATE_PREFIXES } from '../lib/routes'

export default function robots(): MetadataRoute.Robots {
  // A test copy asks every crawler to stay out (src/lib/site.ts).
  if (!IS_LIVE) return { rules: [{ userAgent: '*', disallow: '/' }] }
  return { rules: [{ userAgent: '*', allow: '/', disallow: PRIVATE_PREFIXES }], sitemap: `${SITE_URL}/sitemap.xml` }
}
