import type { Metadata } from 'next'
import Link from 'next/link'
import { JsonLd } from '../../components/JsonLd'
import { EXAM_TYPES } from '../../lib/store'
import { SITE_URL, getPublicCatalog } from '../../lib/publicCatalog'
import * as S from './styles'

export const metadata: Metadata = {
  title: 'Topics & Subjects',
  description:
    'Browse every subject and topic covered by AceMinds — JAMB, WAEC, NECO and Post-UTME practice questions organised by syllabus topic.',
  alternates: { canonical: '/topics' },
}

export default async function TopicsIndexPage() {
  const { subjects, topics } = await getPublicCatalog()
  const withTopics = subjects
    .map((subject) => ({ subject, topics: topics.filter((t) => t.subjectId === subject.id) }))
    .filter((x) => x.topics.length > 0)

  return (
    <div style={S.page}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Topics', item: `${SITE_URL}/topics` },
          ],
        }}
      />
      <h1 style={{ ...S.h1, marginTop: 0 }}>All topics &amp; subjects</h1>
      <p style={S.lead}>
        Every subject below links to its syllabus topics. Each topic page summarises what AceMinds covers —
        sign in to start practising the questions themselves.
      </p>

      <section aria-labelledby="by-exam" style={{ margin: '32px 0 40px' }}>
        <h2 id="by-exam" style={{ fontSize: 22, marginBottom: 12 }}>
          Browse by exam
        </h2>
        <ul style={S.grid}>
          {EXAM_TYPES.map((exam) => (
            <li key={exam.id}>
              <Link href={`/topics/${exam.slug}`} style={S.card}>
                <strong style={{ fontSize: 17 }}>{exam.label}</strong>
                <span style={{ ...S.muted, display: 'block', marginTop: 4 }}>{exam.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {withTopics.length === 0 && (
        <p style={S.muted}>
          The topic list is loading slowly right now. Please refresh in a moment, or{' '}
          <Link href="/register" style={S.link}>
            create a free account
          </Link>{' '}
          to start practising.
        </p>
      )}

      {withTopics.map(({ subject, topics: subjectTopics }) => (
        <section key={subject.id} style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 24, marginBottom: 4 }}>
            <Link href={`/topics/${subject.slug}`} style={S.link}>
              {subject.name}
            </Link>
          </h2>
          <p style={{ ...S.muted, marginTop: 0 }}>
            {subjectTopics.length} {subjectTopics.length === 1 ? 'topic' : 'topics'}
          </p>
          <ul style={S.pillList}>
            {subjectTopics.map((topic) => (
              <li key={topic.code}>
                <Link href={`/topics/${topic.code}`} style={S.pill}>
                  {topic.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
