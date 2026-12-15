import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '../../../components/JsonLd'
import { EXAM_TYPES, getExamBySlug, subjectName, type ExamType } from '../../../lib/store'
import {
  examsOfSubject,
  getPublicCatalog,
  subjectsOfExam,
  type PublicCatalog,
  type PublicSubject,
  type PublicTopic,
} from '../../../lib/publicCatalog'
import { FREE_ANSWER, SITE_URL, examGuide, faqJsonLd, nf, og, roundedDown, type Faq } from '../../../lib/site'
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

/** "JAMB, WAEC and NECO" — the school exams a subject is practised for, by board name. */
function boardsOf(subject: PublicSubject): string[] {
  return examsOfSubject(subject)
    .filter((e) => ['utme', 'ssce', 'neco-ssce'].includes(e.id))
    .map((e) => e.label.split(' ')[0])
}

/** Link to a topic, subject or exam page at the address it is canonical at. */
function hrefOf(code: string): string {
  return `/topics/${encodeURIComponent(code.toLowerCase())}`
}

function listOf(names: string[]): string {
  return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** "1,456 Mathematics questions: 1,255 objective and 201 theory". */
function countLine(subject: PublicSubject): string | undefined {
  const n = subject.count
  if (!n || n.total === 0) return undefined
  const split =
    n.theory > 0 && n.objective > 0
      ? `: ${nf.format(n.objective)} objective and ${nf.format(n.theory)} theory`
      : n.theory > 0
        ? ', all theory'
        : ', all objective (multiple-choice)'
  return `${nf.format(n.total)} ${subject.name} ${n.total === 1 ? 'question' : 'questions'}${split}`
}

function subjectFaqs(subject: PublicSubject, topicCount: number): Faq[] {
  const exams = examsOfSubject(subject).map((e) => e.label)
  const line = countLine(subject)
  const faqs: Faq[] = []
  if (line) {
    faqs.push({
      q: `How many ${subject.name} questions are on AceMinds?`,
      a: `AceMinds has ${line}${topicCount > 0 ? `, organised into ${topicCount} ${topicCount === 1 ? 'topic' : 'topics'}` : ''}. The number changes as questions are added or withdrawn.`,
    })
  }
  if (exams.length > 0) {
    faqs.push({
      q: `Which exams can I practise ${subject.name} for?`,
      a: `${subject.name} is available for ${listOf(exams)} on AceMinds.`,
    })
  }
  faqs.push({ q: `Is ${subject.name} practice on AceMinds free?`, a: FREE_ANSWER })
  return faqs
}

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const catalog = await getPublicCatalog()
  const found = resolve(catalog, params.code)
  if (!found) return { title: 'Topic not found', robots: { index: false } }
  const canonical = `/topics/${params.code.toLowerCase()}`
  const page = (title: string, description: string): Metadata => ({
    title,
    description,
    alternates: { canonical },
    openGraph: og({ title: `${title} | AceMinds`, description, path: canonical }),
  })

  if (found.kind === 'exam') {
    const guide = examGuide(found.exam)
    return page(
      guide?.title ?? `${found.exam.label} CBT Practice`,
      `Practise for ${found.exam.label} on AceMinds: questions by subject and syllabus topic, instant marking, timed practice and mock exams. Start free.`,
    )
  }
  if (found.kind === 'subject') {
    const { subject } = found
    const boards = boardsOf(subject)
    const n = subject.count?.total
    const hasTopics = catalog.topics.some((t) => t.subjectId === subject.id)
    return page(
      `${subject.name} Past Questions & CBT Practice${boards.length ? ` — ${boards.join(', ')}` : ''}`,
      `${n ? `Practise ${roundedDown(n)} ${subject.name} questions` : `Practise ${subject.name} questions`}${boards.length ? ` for ${listOf(boards)}` : ''} on AceMinds${hasTopics ? ', organised by syllabus topic' : ''}. Instant marking, timed practice and mock exams. Start free.`,
    )
  }
  const { topic, subject } = found
  const boards = subject ? boardsOf(subject) : []
  return page(
    `${topic.name}${subject ? ` — ${subject.name} Practice Questions` : ''}`,
    `Practise ${topic.name}${subject ? ` (${subject.name})` : ''} questions${boards.length ? ` for ${listOf(boards)}` : ''} on AceMinds. Instant marking, timed practice and progress tracking. Start free.`,
  )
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

function Faqs({ title, faqs }: { title: string; faqs: Faq[] }) {
  if (faqs.length === 0) return null
  return (
    <section aria-labelledby="faq" style={S.section}>
      <JsonLd data={faqJsonLd(faqs)} />
      <h2 id="faq" style={S.h2}>
        {title}
      </h2>
      {faqs.map((f) => (
        <div key={f.q}>
          <h3 style={S.question}>{f.q}</h3>
          <p style={S.prose}>{f.a}</p>
        </div>
      ))}
    </section>
  )
}

/** The three ways to practise — the same on every page, stated once. */
function HowItWorks({ what }: { what: string }) {
  return (
    <section aria-labelledby="how" style={S.section}>
      <h2 id="how" style={S.h2}>
        How to practise {what} on AceMinds
      </h2>
      <ol style={{ ...S.prose, paddingLeft: 22 }}>
        <li>
          <Link href="/register" style={S.link}>
            Create a free account
          </Link>{' '}
          and choose your exam and subjects. No card is needed.
        </li>
        <li>Open Practice, pick the subject, then a topic or a mixed set, and answer. Objective questions are marked straight away.</li>
        <li>Retry the questions you got wrong, then sit a timed mock exam when you are ready.</li>
      </ol>
    </section>
  )
}

export default async function TopicPage({ params }: { params: { code: string } }) {
  const catalog = await getPublicCatalog()
  const found = resolve(catalog, params.code)
  if (!found) notFound()

  // ---------- exam hub ----------
  if (found.kind === 'exam') {
    const { exam } = found
    const guide = examGuide(exam)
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
        <h1 style={S.h1}>{guide?.heading ?? `${exam.label} CBT practice`}</h1>
        <p style={S.lead}>{guide?.about ?? exam.blurb}</p>
        <Actions label={`Start ${exam.label} practice free`} />

        {guide && (
          <section aria-labelledby="at-a-glance" style={S.section}>
            <h2 id="at-a-glance" style={S.h2}>
              {exam.label} at a glance
            </h2>
            <dl style={S.facts}>
              {guide.facts.map(([label, value]) => (
                <div key={label} style={S.factRow}>
                  <dt style={S.factLabel}>{label}</dt>
                  <dd style={S.factValue}>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {guide && subjects.length > 0 && (
          <section aria-labelledby="on-aceminds" style={S.section}>
            <h2 id="on-aceminds" style={S.h2}>
              {exam.label} practice on AceMinds
            </h2>
            <p style={S.prose}>{guide.coverage.replace('{subjects}', String(subjects.length))}</p>
            <p style={S.prose}>{exam.subjectHint}</p>
          </section>
        )}

        <section aria-labelledby="exam-subjects" style={S.section}>
          <h2 id="exam-subjects" style={S.h2}>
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
                        {count > 0 ? `${count} ${count === 1 ? 'topic' : 'topics'}` : 'Mixed questions'}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {guide && <Faqs title={`${exam.label}: common questions`} faqs={guide.faqs} />}

        <section aria-labelledby="other-exams" style={S.section}>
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
    const exams = subject ? examsOfSubject(subject) : []
    const line = subject ? countLine(subject) : undefined
    const trail = [
      { name: 'Home', href: '/' },
      { name: 'Topics', href: '/topics' },
      ...(subject ? [{ name: subject.name, href: `/topics/${subject.slug}` }] : []),
      { name: topic.name, href: hrefOf(topic.code) },
    ]
    return (
      <article style={S.narrow}>
        <Breadcrumbs trail={trail} />
        <h1 style={S.h1}>{topic.name}</h1>
        <p style={S.lead}>
          {topic.name} is {subject ? `a ${subject.name} topic` : 'a topic'} you can practise on AceMinds
          {exams.length > 0 ? ` for ${listOf(exams.map((e) => e.label))}` : ''}. Answer the questions one at a time
          with instant marking, or against the clock, and see how your accuracy in this topic changes.
          {topic.count ? ` There ${topic.count === 1 ? 'is 1 question' : `are ${topic.count.toLocaleString('en-NG')} questions`} in this topic today.` : ''}
        </p>
        <Actions label="Start practising free" />

        <HowItWorks what="this topic" />

        {subject && (
          <section aria-labelledby="about-subject" style={S.section}>
            <h2 id="about-subject" style={S.h2}>
              {subject.name} on AceMinds
            </h2>
            <p style={S.prose}>
              {line ? `AceMinds has ${line}` : `AceMinds has ${subject.name} questions`}, organised into{' '}
              {siblings.length + 1} {siblings.length === 0 ? 'topic' : 'topics'}.{' '}
              <Link href={`/topics/${subject.slug}`} style={S.link}>
                All {subject.name} topics
              </Link>
            </p>
          </section>
        )}

        {siblings.length > 0 && (
          <section aria-labelledby="more-topics" style={S.section}>
            <h2 id="more-topics" style={S.h2}>
              More {subject ? subject.name : ''} topics
            </h2>
            <ul style={S.pillList}>
              {siblings.slice(0, 24).map((sib) => (
                <li key={sib.code}>
                  <Link href={hrefOf(sib.code)} style={S.pill}>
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

        {exams.length > 0 && (
          <section aria-labelledby="topic-exams" style={S.section}>
            <h2 id="topic-exams" style={S.h2}>
              Exams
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

  // ---------- subject hub ----------
  const { subject } = found
  const subjectTopics = catalog.topics.filter((t) => t.subjectId === subject.id)
  const exams = examsOfSubject(subject)
  const line = countLine(subject)
  return (
    <article style={S.narrow}>
      <Breadcrumbs
        trail={[
          { name: 'Home', href: '/' },
          { name: 'Topics', href: '/topics' },
          { name: subject.name, href: `/topics/${subject.slug}` },
        ]}
      />
      <h1 style={S.h1}>{subject.name} past questions and CBT practice</h1>
      <p style={S.lead}>
        {line ? `AceMinds has ${line}` : `AceMinds has ${subject.name} questions`}
        {exams.length > 0 ? `, for ${listOf(exams.map((e) => e.label))}` : ''}.{' '}
        {subjectTopics.length > 0
          ? 'Pick a syllabus topic below, or practise a mixed set across the whole subject.'
          : 'Questions in this subject are practised as a mixed set.'}
      </p>
      <Actions label={`Start ${subject.name} practice free`} />
      {subjectTopics.length > 0 && (
        <section aria-labelledby="subject-topics" style={S.section}>
          <h2 id="subject-topics" style={S.h2}>
            {subject.name} syllabus topics
          </h2>
          <ul style={S.pillList}>
            {subjectTopics.map((t) => (
              <li key={t.code}>
                <Link href={hrefOf(t.code)} style={S.pill}>
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <HowItWorks what={subject.name} />

      {exams.length > 0 && (
        <section aria-labelledby="subject-exams" style={S.section}>
          <h2 id="subject-exams" style={S.h2}>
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

      <Faqs title={`${subject.name}: common questions`} faqs={subjectFaqs(subject, subjectTopics.length)} />
    </article>
  )
}
