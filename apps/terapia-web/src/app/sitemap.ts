import type { MetadataRoute } from 'next'
import { SITE_URL } from '../lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/about', '/privacy', '/crisis', '/exercises/grounding', '/exercises/breathing'].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: 'monthly',
    priority: path === '/' ? 1 : 0.6,
  }))
}
