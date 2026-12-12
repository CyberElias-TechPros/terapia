import type { MetadataRoute } from 'next'

const SITE_URL = 'https://aceminds.name.ng'
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/register`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/login`, changeFrequency: 'weekly', priority: 0.5 },
    { url: `${SITE_URL}/topics`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
  ]

  let topicRoutes: MetadataRoute.Sitemap = []
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    try {
      const headers = {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      }
      const [topicsRes, subjectsRes] = await Promise.all([
        fetch(`${SUPABASE_URL}/rest/v1/topics?select=code`, {
          headers,
          cache: 'force-cache',
        }),
        fetch(`${SUPABASE_URL}/rest/v1/subjects?select=code`, {
          headers,
          cache: 'force-cache',
        }),
      ])
      const topics: { code: string }[] = topicsRes.ok ? await topicsRes.json() : []
      const subjects: { code: string }[] = subjectsRes.ok ? await subjectsRes.json() : []
      topicRoutes = [
        ...topics.map((t) => ({
          url: `${SITE_URL}/topics/${t.code}`,
          changeFrequency: 'weekly' as const,
          priority: 0.6,
        })),
        ...subjects.map((s) => ({
          url: `${SITE_URL}/topics/${s.code.toLowerCase()}`,
          changeFrequency: 'weekly' as const,
          priority: 0.7,
        })),
      ]
    } catch {
      // Build must not fail if Supabase is unreachable — static routes still ship.
    }
  }

  return [...staticRoutes, ...topicRoutes]
}
