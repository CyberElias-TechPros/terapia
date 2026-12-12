import type { MetadataRoute } from 'next'
import { EXAM_TYPES } from '../lib/store'
import { SITE_URL, getPublicCatalog } from '../lib/publicCatalog'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/register`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/login`, changeFrequency: 'weekly', priority: 0.5 },
    { url: `${SITE_URL}/topics`, changeFrequency: 'daily', priority: 0.8 },
    ...EXAM_TYPES.map((e) => ({
      url: `${SITE_URL}/topics/${e.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    { url: `${SITE_URL}/sources`, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
  ]

  // Only catalogue subjects and real syllabus topics — the same filter the pages use, so
  // the sitemap never advertises a URL that would 404. Empty if Supabase is unreachable.
  const { subjects, topics } = await getPublicCatalog()
  const catalogRoutes: MetadataRoute.Sitemap = [
    ...subjects.map((s) => ({
      url: `${SITE_URL}/topics/${s.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...topics.map((t) => ({
      url: `${SITE_URL}/topics/${t.code}`,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
  ]

  return [...staticRoutes, ...catalogRoutes]
}
