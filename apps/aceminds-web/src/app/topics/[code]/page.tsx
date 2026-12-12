import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

type Subject = { id: string; code: string; name: string }
type Topic = { code: string; name: string; subject_id: string }

async function getAll(): Promise<{ subjects: Subject[]; topics: Topic[] }> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return { subjects: [], topics: [] }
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
    return {
      subjects: subjectsRes.ok ? await subjectsRes.json() : [],
      topics: topicsRes.ok ? await topicsRes.json() : [],
    }
  } catch {
    // Build-time network limits must not break the build; pages fall back to notFound.
    return { subjects: [], topics: [] }
  }
}

export async function generateStaticParams() {
  const { subjects, topics } = await getAll()
  return [
    ...topics.map((t) => ({ code: t.code })),
    ...subjects.map((s) => ({ code: s.code.toLowerCase() })),
  ]
}

export async function generateMetadata({
  params,
}: {
  params: { code: string }
}): Promise<Metadata> {
  const { subjects, topics } = await getAll()
  const code = params.code.toLowerCase()
  const subject = subjects.find((s) => s.code.toLowerCase() === code)
  const topic = topics.find((t) => t.code.toLowerCase() === code)

  if (topic) {
    const subj = subjects.find((s) => s.id === topic.subject_id)
    const title = `${topic.name}${subj ? ` — ${subj.name}` : ''}`
    return {
      title,
      description: `Practise ${topic.name} with curated CBT past questions${subj ? ` for ${subj.name}` : ''} on AceMinds. Timed practice, instant scoring and progress tracking.`,
      alternates: { canonical: `/topics/${params.code}` },
      openGraph: { title, url: `/topics/${params.code}` },
    }
  }
  if (subject) {
    const title = `${subject.name} CBT Practice`
    return {
      title,
      description: `Free ${subject.name} CBT practice on AceMinds — past questions organised by syllabus topic, timed mode and full mock exams.`,
      alternates: { canonical: `/topics/${params.code}` },
      openGraph: { title, url: `/topics/${params.code}` },
    }
  }
  return { title: 'Topic not found' }
}

const pillStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '6px 14px',
  borderRadius: 999,
  border: '1px solid rgba(255,255,255,0.14)',
  background: 'rgba(255,255,255,0.05)',
  color: '#e6e9f5',
  fontSize: 14,
  textDecoration: 'none',
}

export default async function TopicPage({ params }: { params: { code: string } }) {
  const { subjects, topics } = await getAll()
  const code = params.code.toLowerCase()

  const subject = subjects.find((s) => s.code.toLowerCase() === code)
  const topic = topics.find((t) => t.code.toLowerCase() === code)
  if (!subject && !topic) notFound()

  if (topic) {
    const subj = subjects.find((s) => s.id === topic.subject_id)
    const siblings = topics.filter((t) => t.subject_id === topic.subject_id && t.code !== topic.code)
    return (
      <article style={{ maxWidth: 800, margin: '0 auto', padding: '48px 24px' }}>
        <p style={{ color: '#6b7499', fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 }}>
          <Link href="/topics" style={{ color: '#7dd3fc', textDecoration: 'none' }}>
            Topics
          </Link>
          {subj && (
            <>
              {' / '}
              <Link
                href={`/topics/${subj.code.toLowerCase()}`}
                style={{ color: '#7dd3fc', textDecoration: 'none' }}
              >
                {subj.name}
              </Link>
            </>
          )}
        </p>
        <h1 style={{ fontFamily: 'var(--font-fraunces), Georgia, serif', fontSize: 40, marginTop: 8 }}>
          {topic.name}
        </h1>
        <p style={{ color: '#c3cae6', lineHeight: 1.7 }}>
          {topic.name} is one of the syllabus areas covered on AceMinds. Work through curated CBT past
          questions in timed practice mode, review explanations where available, and watch your accuracy
          improve across this topic before your exam date.
        </p>
        <div style={{ display: 'flex', gap: 12, margin: '24px 0' }}>
          <Link
            href="/register"
            style={{
              ...pillStyle,
              background: '#2357d3',
              borderColor: '#2357d3',
              color: '#fff',
              fontWeight: 700,
            }}
          >
            Start practising free
          </Link>
          <Link href="/login" style={pillStyle}>
            Sign in
          </Link>
        </div>
        {siblings.length > 0 && (
          <section>
            <h2 style={{ fontSize: 20 }}>
              More {subj ? subj.name : ''} topics
            </h2>
            <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {siblings.slice(0, 24).map((sib) => (
                <li key={sib.code}>
                  <Link href={`/topics/${sib.code}`} style={pillStyle}>
                    {sib.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    )
  }

  // Subject hub (e.g. /topics/jamb)
  const subjTopics = topics.filter((t) => t.subject_id === subject!.id)
  const examName = subject!.name
  return (
    <article style={{ maxWidth: 800, margin: '0 auto', padding: '48px 24px' }}>
      <p style={{ color: '#6b7499', fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 }}>
        <Link href="/topics" style={{ color: '#7dd3fc', textDecoration: 'none' }}>
          Subjects
        </Link>
      </p>
      <h1 style={{ fontFamily: 'var(--font-fraunces), Georgia, serif', fontSize: 40, marginTop: 8 }}>
        {examName} CBT Practice
      </h1>
      <p style={{ color: '#c3cae6', lineHeight: 1.7 }}>
        Prepare for {examName} with real CBT past questions on AceMinds. Pick a syllabus topic below to
        practise in exam conditions — timed mode, instant scoring and progress tracking included.
      </p>
      <div style={{ display: 'flex', gap: 12, margin: '24px 0' }}>
        <Link
          href="/register"
          style={{ ...pillStyle, background: '#2357d3', borderColor: '#2357d3', color: '#fff', fontWeight: 700 }}
        >
          Start {examName} practice free
        </Link>
        <Link href="/login" style={pillStyle}>
          Sign in
        </Link>
      </div>
      <section>
        <h2 style={{ fontSize: 20 }}>{examName} syllabus topics</h2>
        <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {subjTopics.map((t) => (
            <li key={t.code}>
              <Link href={`/topics/${t.code}`} style={pillStyle}>
                {t.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  )
}
