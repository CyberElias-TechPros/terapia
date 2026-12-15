import type { MetadataRoute } from 'next'
import { SITE_URL } from '../lib/site'
import { PUBLIC_PAGES } from '../lib/routes'

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: 'monthly',
    priority: path === '/' ? 1 : 0.6,
  }))
}
