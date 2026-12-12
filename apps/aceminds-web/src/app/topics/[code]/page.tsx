import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '../../../components/JsonLd'
import { EXAM_TYPES, getExamBySlug, subjectName, type ExamType } from '../../../lib/store'
import {
  SITE_URL,
  examsOfSubject,
  getPublicCatalog,
  subjectsOfExam,
  type PublicCatalog,
  type PublicSubject,
  type PublicTopic,
} from '../../../lib/publicCatalog'
import * as S from '../styles'

// /topics/<code> resolves, in order, to:
//   an exam hub     — /topics/jamb, /topics/waec, /topics/neco, /topics/post-utme
//   a subject hub   — /topics/mth
//   a topic page    — /topics/mth-algebra
type Resolved =
  | { kind: 'exam'; exam: ExamType }
  | { kind: 'subject'; subject: PublicSubject }
  | { kind: 'topic'; topic: PublicTopic; subject: PublicSubject | undefined }
  | null

function resolve(catalog: PublicCatalog, raw: string): Resolved {
  const code = decodeURIComponent(raw).toLowerCase()
  const exam = getExamBySlug(code)
  if (exam) return { kind: 'exam', exam }
  const subject = catalog.subjects.find((s) => s.slug === code)
  if (subject) return { kind: 'subject', subject }
  const topic = catalog.topics.find((t) => t.code.toLowerCase() === code)
  if (topic) return { kind: 'topic', topic, subject: catalog.subjects.find((s) => s.id === topic.subjectId) }
  return null
}

export async function generateStaticParams() {
  const { subjects, topics } = await getPublicCatalog()
  return [
    ...EXAM_TYPES.map((e) => ({ code: e.slug })),
    ...subjects.map((s) => ({ code: s.slug })),
    ...topics.map((t) => ({ code: t.code })),
  ]
}

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const found = resolve(await getPublicCatalog(), params.code)
  if (!found) return { title: 'Topic not found', robots: { index: false } }
  const canonical = `/topics/${params.code.toLowerCase()}`

  if (found.kind === 'exam') {
    const title = `${found.exam.label} CBT Practice — subjects & topics`
    return {
      title,
      description: `Prepare for ${found.exam.name} on AceMinds: practice questions organised by subject and syllabus topic, timed practice and mock exams.`,
      alternates: { canonical },
      openGraph: { title, url: canonical },
    }
  }
  if (found.kind === 'subject') {
    const title = `${found.subject.name} CBT Practice`
    return {
      title,
      description: `${found.subject.name} CBT practice on AceMinds — questions organised by syllabus topic, timed mode and mock exams. Start free.`,
      alternates: { canonical },
      openGraph: { title, url: canonical },
    }
  }
  const title = `${found.topic.name}${found.subject ? ` — ${found.subject.name}` : ''}`
  return {
    title,
    description: `Practise ${found.topic.name}${found.subject ? ` (${found.subject.name})` : ''} with CBT questions on AceMinds. Timed practice, instant scoring and progress tracking.`,
    alternates: { canonical },
    openGraph: { title, url: canonical },
  }
}

function Breadcrumbs({ trail }: { trail: { name: string; href: string }[] }) {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: trail.map((t, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: t.name,
            item: `${SITE_URL}${t.href}`,
          })),
        }}
      />
      <nav aria-label="Breadcrumb">
        <p style={S.crumbs}>
          {trail.slice(0, -1).map((t, i) => (
            <span key={t.href}>
              {i > 0 && ' / '}
              <Link href={t.href} style={S.link}>
                {t.name}
              </Link>
            </span>
          ))}
        </p>
      </nav>
    </>
  )
}

function Actions({ label }: { label: string }) {
  return (
    <div style={{ display: 'flex', gap: 12, margin: '24px 0', flexWrap: 'wrap' }}>
      <Link href="/register" style={S.cta}>
        {label}
      </Link>
      <Link href="/login" style={S.pill}>
        Sign in
      </Link>
    </div>
  )
}

export default async function TopicPage({ params }: { params: { code: string } }) {
  const catalog = await getPublicCatalog()
  const found = resolve(catalog, params.code)
  if (!found) notFound()

  // ---------- exam hub ----------
  if (found.kind === 'exam') {
    const { exam } = found
    const subjects = subjectsOfExam(catalog, exam)
    const others = EXAM_TYPES.filter((e) => e.id !== exam.id)
    return (
      <article style={S.page}>
        <Breadcrumbs
          trail={[
            { name: 'Home', href: '/' },
            { name: 'Topics', href: '/topics' },
            { name: exam.label, href: `/topics/${exam.slug}` },
          ]}
        />
        <h1 style={S.h1}>{exam.label} CBT practice</h1>
        <p style={S.lead}>
          {exam.blurb} {exam.subjectHint} Pick a subject below to see the syllabus topics AceMinds covers,
          then practise them in exam conditions — timed mode, instant scoring and progress tracking.
        </p>
        <Actions label={`Start ${exam.label} practice free`} />

        <section aria-labelledby="exam-subjects">
          <h2 id="exam-subjects" style={{ fontSize: 22 }}>
            {exam.label} subjects
          </h2>
          {subjects.length === 0 ? (
            <p style={S.muted}>
              Subjects for {exam.label} are being prepared.{' '}
              <Link href="/topics" style={S.link}>
                Browse all topics
              </Link>{' '}
              in the meantime.
            </p>
          ) : (
            <ul style={S.grid}>
              {subjects.map((s) => {
                const count = catalog.topics.filter((t) => t.subjectId === s.id).length
                return (
                  <li key={s.id}>
                    <Link href={`/topics/${s.slug}`} style={S.card}>
                      <strong>{subjectName(s.appSubject, exam)}</strong>
                      <span style={{ ...S.muted, display: 'block', marginTop: 4 }}>
                        {count} {count === 1 ? 'topic' : 'topics'}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="other-exams" style={{ marginTop: 40 }}>
          <h2 id="other-exams" style={{ fontSize: 20 }}>
            Other exams
          </h2>
          <ul style={S.pillList}>
            {others.map((e) => (
              <li key={e.id}>
                <Link href={`/topics/${e.slug}`} style={S.pill}>
                  {e.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </article>
    )
  }

  // ---------- topic page ----------
  if (found.kind === 'topic') {
    const { topic, subject } = found
    const siblings = catalog.topics.filter((t) => t.subjectId === topic.subjectId && t.code !== topic.code)
    const trail = [
      { name: 'Home', href: '/' },
      { name: 'Topics', href: '/topics' },
      ...(subject ? [{ name: subject.name, href: `/topics/${subject.slug}` }] : []),
      { name: topic.name, href: `/topics/${topic.code}` },
    ]
    return (
      <article style={S.narrow}>
        <Breadcrumbs trail={trail} />
        <h1 style={S.h1}>{topic.name}</h1>
        <p style={S.lead}>
          {topic.name} is one of the{subject ? ` ${subject.name}` : ''} syllabus areas covered on AceMinds.
          Work through CBT questions in timed practice mode, review explanations where available, and watch
          your accuracy improve across this topic before your exam date.
        </p>
        <Actions label="Start practising free" />
        {siblings.length > 0 && (
          <section aria-labelledby="more-topics">
            <h2 id="more-topics" style={{ fontSize: 20 }}>
              More {subject ? subject.name : ''} topics
            </h2>
            <ul style={S.pillList}>
              {siblings.slice(0, 24).map((sib) => (
                <li key={sib.code}>
                  <Link href={`/topics/${sib.code}`} style={S.pill}>
                    {sib.name}
                  </Link>
                </li>
              ))}
            </ul>
            {subject && siblings.length > 24 && (
              <p style={{ marginTop: 16 }}>
                <Link href={`/topics/${subject.slug}`} style={S.link}>
                  See all {siblings.length + 1} {subject.name} topics →
                </Link>
              </p>
            )}
          </section>
        )}
      </article>
    )
  }

  // ---------- subject hub ----------
  const { subject } = found
  const subjectTopics = catalog.topics.filter((t) => t.subjectId === subject.id)
  const exams = examsOfSubject(subject)
  return (
    <article style={S.narrow}>
      <Breadcrumbs
        trail={[
          { name: 'Home', href: '/' },
          { name: 'Topics', href: '/topics' },
          { name: subject.name, href: `/topics/${subject.slug}` },
        ]}
      />
      <h1 style={S.h1}>{subject.name} CBT practice</h1>
      <p style={S.lead}>
        Prepare for {subject.name} with CBT questions on AceMinds. Pick a syllabus topic below to practise in
        exam conditions — timed mode, instant scoring and progress tracking included.
      </p>
      <Actions label={`Start ${subject.name} practice free`} />
      <section aria-labelledby="subject-topics">
        <h2 id="subject-topics" style={{ fontSize: 20 }}>
          {subject.name} syllabus topics
        </h2>
        {subjectTopics.length === 0 ? (
          <p style={S.muted}>Topics for {subject.name} are being organised — check back soon.</p>
        ) : (
          <ul style={S.pillList}>
            {subjectTopics.map((t) => (
              <li key={t.code}>
                <Link href={`/topics/${t.code}`} style={S.pill}>
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      {exams.length > 0 && (
        <section aria-labelledby="subject-exams" style={{ marginTop: 40 }}>
          <h2 id="subject-exams" style={{ fontSize: 20 }}>
            Exams that include {subject.name}
          </h2>
          <ul style={S.pillList}>
            {exams.map((e) => (
              <li key={e.id}>
                <Link href={`/topics/${e.slug}`} style={S.pill}>
                  {e.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
