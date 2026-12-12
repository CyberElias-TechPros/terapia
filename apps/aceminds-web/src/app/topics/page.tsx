import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Topics & Subjects',
  description:
    'Browse every subject and topic covered by AceMinds — JAMB, WAEC, NECO and Post-UTME past questions organised by syllabus topic.',
  alternates: { canonical: '/topics' },
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

type Subject = { id: string; code: string; name: string }
type Topic = { code: string; name: string; subject_id: string }

async function getData(): Promise<{ subjects: Subject[]; topicsBySubject: Record<string, Topic[]> }> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return { subjects: [], topicsBySubject: {} }
  try {
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  const [subjectsRes, topicsRes] = await Promise.all([
    fetch(`${SUPABASE_URL}/rest/v1/subjects?select=id,code,name&order=code`, {
      headers,
      cache: 'force-cache',
    }),
    fetch(`${SUPABASE_URL}/rest/v1/topics?select=code,name,subject_id&order=code`, {
      headers,
      cache: 'force-cache',
    }),
  ])
  const subjects: Subject[] = subjectsRes.ok ? await subjectsRes.json() : []
  const topics: Topic[] = topicsRes.ok ? await topicsRes.json() : []
  const topicsBySubject: Record<string, Topic[]> = {}
  for (const t of topics) {
    ;(topicsBySubject[t.subject_id] ??= []).push(t)
  }
  return { subjects, topicsBySubject }
  } catch {
    return { subjects: [], topicsBySubject: {} }
  }
}

export default async function TopicsIndexPage() {
  const { subjects, topicsBySubject } = await getData()
  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '48px 24px' }}>
      <h1 style={{ fontFamily: 'var(--font-fraunces), Georgia, serif', fontSize: 40, marginTop: 0 }}>
        All topics & subjects
      </h1>
      <p style={{ color: '#9aa3c7', maxWidth: 640 }}>
        Every subject below links to its syllabus topics. Each topic page summarises what AceMinds covers —
        sign in to start practising the questions themselves.
      </p>
      {subjects.map((subject) => {
        const topics = topicsBySubject[subject.id] ?? []
        if (topics.length === 0) return null
        return (
          <section key={subject.id} style={{ marginBottom: 40 }}>
            <h2 style={{ fontSize: 24, marginBottom: 4 }}>
              <Link href={`/topics/${subject.code.toLowerCase()}`} style={{ color: '#7dd3fc', textDecoration: 'none' }}>
                {subject.name}
              </Link>
            </h2>
            <p style={{ color: '#6b7499', fontSize: 14, marginTop: 0 }}>{topics.length} topics</p>
            <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {topics.map((topic) => (
                <li key={topic.code}>
                  <Link
                    href={`/topics/${topic.code}`}
                    style={{
                      display: 'inline-block',
                      padding: '6px 14px',
                      borderRadius: 999,
                      border: '1px solid rgba(255,255,255,0.14)',
                      background: 'rgba(255,255,255,0.05)',
                      color: '#e6e9f5',
                      fontSize: 14,
                      textDecoration: 'none',
                    }}
                  >
                    {topic.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
