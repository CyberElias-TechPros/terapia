import type { Metadata } from 'next'
import Link from 'next/link'
import { JsonLd } from '../../components/JsonLd'
import { EXAM_TYPES } from '../../lib/store'
import { getPublicCatalog } from '../../lib/publicCatalog'
import { SITE_URL, nf, og, roundedDown } from '../../lib/site'
import * as S from './styles'

const TITLE = 'All Subjects & Topics — JAMB, WAEC, NECO & Post-UTME'
const DESCRIPTION =
  'Browse every subject and syllabus topic you can practise on AceMinds — JAMB, WAEC, NECO and Post-UTME questions organised by subject and topic.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/topics' },
  openGraph: og({ title: `${TITLE} | AceMinds`, description: DESCRIPTION, path: '/topics' }),
}

export default async function TopicsIndexPage() {
  const { subjects, topics, totals } = await getPublicCatalog()
  const withTopics = subjects.map((subject) => ({ subject, topics: topics.filter((t) => t.subjectId === subject.id) }))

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
      <h1 style={{ ...S.h1, marginTop: 0 }}>All subjects &amp; topics</h1>
      <p style={S.lead}>
        {totals && totals.total > 0 && (
          <>
            AceMinds has {roundedDown(totals.total)} practice questions in {subjects.length} subjects.{' '}
          </>
        )}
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
            {[
              subject.count ? `${nf.format(subject.count.total)} questions` : '',
              subjectTopics.length > 0 ? `${subjectTopics.length} ${subjectTopics.length === 1 ? 'topic' : 'topics'}` : 'practised as a mixed set',
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <ul style={S.pillList}>
            {subjectTopics.map((topic) => (
              <li key={topic.code}>
                <Link href={`/topics/${encodeURIComponent(topic.code.toLowerCase())}`} style={S.pill}>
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
