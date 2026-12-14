import type { MetadataRoute } from 'next'
import { SITE_URL } from '../lib/publicCatalog'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/results/', '/admin', '/settings', '/onboarding', '/upgrade', '/dashboard', '/practice', '/mock', '/progress', '/mistakes', '/reset'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
