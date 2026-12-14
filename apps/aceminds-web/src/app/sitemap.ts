import type { MetadataRoute } from 'next'
import { EXAM_TYPES } from '../lib/store'
import { SITE_URL, getPublicCatalog } from '../lib/publicCatalog'

// Read the catalogue again every six hours (CATALOG_MAX_AGE), not only when the site is redeployed.
export const revalidate = 21600

/** The address a topic, subject or exam page is served (and canonicalised) at. */
function topicUrl(code: string): string {
  return `${SITE_URL}/topics/${encodeURIComponent(code.toLowerCase())}`
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/register`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/login`, changeFrequency: 'weekly', priority: 0.5 },
    { url: `${SITE_URL}/topics`, changeFrequency: 'daily', priority: 0.8 },
    ...EXAM_TYPES.map((e) => ({
      url: topicUrl(e.slug),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    { url: `${SITE_URL}/sources`, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
  ]

  // Only catalogue subjects and real syllabus topics — the same filter the pages use, so
  // the sitemap never advertises a URL that would 404. Empty only when the catalogue could
  // not be read while the site was being built; a failed refresh keeps the last good copy.
  const { subjects, topics } = await getPublicCatalog()
  const catalogRoutes: MetadataRoute.Sitemap = [
    ...subjects.map((s) => ({
      url: topicUrl(s.slug),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...topics.map((t) => ({
      url: topicUrl(t.code),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
  ]

  // /topics/<code> resolves exam, then subject, then topic, so a code used twice is one
  // page. List each address once, keeping the first (highest-priority) entry.
  const seen = new Set<string>()
  return [...staticRoutes, ...catalogRoutes].filter((r) => !seen.has(r.url) && seen.add(r.url))
}
