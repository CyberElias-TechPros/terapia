import type { Metadata } from 'next'
import Link from 'next/link'
import * as S from '../topics/styles'

export const metadata: Metadata = {
  title: 'Sources & credits',
  description:
    'Where AceMinds practice questions come from, the licence each source is used under, how questions are checked before they go live, and how to report a problem.',
  alternates: { canonical: '/sources' },
}

// Keep in step with the licence ledger in docs/07-dataset-sources.md and with the cleared
// list in supabase/aceminds/ops/publish-cleared-sources.sql. Only sources whose questions
// may actually be published belong here.
const SOURCES = [
  {
    name: 'AceMinds originals',
    by: 'Written by the AceMinds team',
    licence: 'Owned by AceMinds',
    note: 'Questions and worked explanations written for this platform.',
  },
  {
    name: 'okosodo-past-question',
    by: 'PROFESSOR-eng-maker (GitHub)',
    licence: 'MIT licence',
    note: 'Original exam-style practice questions, used and adapted under the MIT licence.',
    href: 'https://github.com/PROFESSOR-eng-maker/okosodo-past-question',
  },
  {
    name: 'ALOC Station',
    by: 'aloc.com.ng',
    licence: 'ALOC API terms — credited, not resold',
    note: 'Questions obtained through the ALOC question API. We credit ALOC, serve the questions only inside our own practice engine and do not redistribute the raw data.',
    href: 'https://aloc.com.ng',
  },
]

const card: React.CSSProperties = { background: '#fff', border: '1px solid #dbe2ee', borderRadius: 16, padding: '16px 18px' }
const badge: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: '#1e3a8a',
  background: '#e8eefc',
  borderRadius: 999,
  padding: '3px 10px',
}
const h2: React.CSSProperties = { fontSize: 22, margin: '36px 0 10px' }
const para: React.CSSProperties = { ...S.lead, fontSize: 16, maxWidth: 720 }

export default function SourcesPage() {
  return (
    <article style={S.narrow}>
      <p style={S.crumbs}>
        <Link href="/" style={S.link}>
          Home
        </Link>
      </p>
      <h1 style={S.h1}>Sources &amp; credits</h1>
      <p style={para}>
        AceMinds is an independent study tool. This page says where our practice questions come from, what
        permission we use them under, and what happens before a question reaches you.
      </p>

      <h2 style={h2}>Where questions come from</h2>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
        {SOURCES.map((s) => (
          <li key={s.name} style={card}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 12px', alignItems: 'center' }}>
              <h3 style={{ fontSize: 17, margin: 0 }}>
                {s.href ? (
                  <a href={s.href} rel="noopener noreferrer" target="_blank" style={S.link}>
                    {s.name}
                  </a>
                ) : (
                  s.name
                )}
              </h3>
              <span style={badge}>{s.licence}</span>
            </div>
            <p style={{ ...S.muted, margin: '4px 0 8px' }}>{s.by}</p>
            <p style={{ margin: 0, lineHeight: 1.65 }}>{s.note}</p>
          </li>
        ))}
      </ul>
      <p style={{ ...S.muted, marginTop: 10 }}>
        We hold material from other sources too. It stays unpublished until its owner’s permission is
        confirmed, so you will not meet it in practice or mock exams.
      </p>

      <h2 style={h2}>Before a question goes live</h2>
      <ul style={{ ...para, paddingLeft: 20, margin: 0 }}>
        <li>Every imported question starts as a draft with a record of its source and licence.</li>
        <li>It is published only if its source is cleared and it passes our checks: one correct answer, complete options, clean text, no missing diagram or passage, and no duplicate.</li>
        <li>Answer keys stay on our servers until you have answered.</li>
        <li>Questions that learners report are reviewed and corrected or withdrawn.</li>
      </ul>

      <h2 style={h2}>Exam bodies</h2>
      <p style={para}>
        AceMinds is not affiliated with, endorsed by or connected to JAMB, WAEC, NECO or any university. Their
        names are used only to describe the examinations you can practise for. AceMinds does not offer live
        or leaked examination papers, and practice questions may differ from those in a real examination.
        Always follow the official syllabus and instructions of your examination body.
      </p>

      <h2 style={h2}>Spotted a mistake, or own some of this content?</h2>
      <p style={para}>
        Use <strong>Report issue</strong> on any question in your results, or email{' '}
        <a href="mailto:support@aceminds.name.ng" style={S.link}>
          support@aceminds.name.ng
        </a>
        . If you are a rights holder and believe a question should not be here, tell us which one — we
        withdraw disputed content promptly while we look into it.
      </p>

      <p style={{ ...S.muted, marginTop: 32 }}>
        See also our <Link href="/terms" style={S.link}>Terms</Link> and{' '}
        <Link href="/privacy" style={S.link}>Privacy Policy</Link>. Last updated: 12 December 2026.
      </p>
    </article>
  )
}
