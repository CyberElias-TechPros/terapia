import type { Metadata } from 'next'
import Link from 'next/link'
import * as S from '../topics/styles'

export const metadata: Metadata = {
  title: 'Sources & credits',
  description:
    'Where AceMinds practice questions come from, how each source is credited, how questions are checked before they go live, and how to report a problem or ask for removal.',
  alternates: { canonical: '/sources' },
}

// Every source with live questions must be credited here. Keep in step with the ledger in
// docs/07-dataset-sources.md; QA-6 in supabase/aceminds/ops/qa-checks.sql lists what is live
// per source. `basis` must say only what is true — never claim a licence we do not hold.
const SOURCES: { name: string; by: string; basis: string; note: string; href?: string }[] = [
  {
    name: 'AceMinds originals',
    by: 'Written by the AceMinds team',
    basis: 'Owned by AceMinds',
    note: 'Questions and worked explanations written for this platform.',
  },
  {
    name: 'smartest.ng',
    by: 'smartest.ng free past-paper pages',
    basis: 'Credited source',
    note: 'Past objective questions from JAMB, WAEC and NECO papers, as published on smartest.ng. This is the largest part of our question bank.',
    href: 'https://smartest.ng',
  },
  {
    name: 'ALOC Station',
    by: 'aloc.com.ng',
    basis: 'ALOC API terms — credited, not redistributed',
    note: 'Past questions obtained through the ALOC question API. We serve them only inside our own practice engine and do not pass on the raw data.',
    href: 'https://aloc.com.ng',
  },
  {
    name: 'jambcbt-premium',
    by: 'Cyberboyone (GitHub)',
    basis: 'Credited source',
    note: 'Syllabus-aligned practice questions that the author describes as original work.',
    href: 'https://github.com/Cyberboyone/jambcbt-premium',
  },
  {
    name: 'okosodo-past-question',
    by: 'PROFESSOR-eng-maker (GitHub)',
    basis: 'MIT licence',
    note: 'Exam-style practice questions, used and adapted under the MIT licence.',
    href: 'https://github.com/PROFESSOR-eng-maker/okosodo-past-question',
  },
  {
    name: 'West African Examinations Council (WAEC)',
    by: 'waeconline.org.ng',
    basis: 'Credited source — © WAEC',
    note: 'Past questions that WAEC has published on its own website.',
    href: 'https://www.waeconline.org.ng',
  },
  {
    name: 'Other past-question sites',
    by: 'exampast, nounupdate, noungeeks',
    basis: 'Credited sources',
    note: 'A small number of past questions collected from public past-question pages.',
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
        AceMinds is an independent study tool. This page says where our practice questions come from, how
        each source is credited, and what happens before a question reaches you.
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
              <span style={badge}>{s.basis}</span>
            </div>
            <p style={{ ...S.muted, margin: '4px 0 8px' }}>{s.by}</p>
            <p style={{ margin: 0, lineHeight: 1.65 }}>{s.note}</p>
          </li>
        ))}
      </ul>
      <p style={{ ...S.muted, marginTop: 10 }}>
        Past examination questions remain the property of the bodies that set them. Being credited here
        does not mean a source has endorsed AceMinds. If you own any of this material and want it
        corrected or removed, see the last section of this page.
      </p>

      <h2 style={h2}>Before a question goes live</h2>
      <ul style={{ ...para, paddingLeft: 20, margin: 0 }}>
        <li>Every imported question is stored with a record of where it came from.</li>
        <li>It goes live only if it can be marked — it has question text and exactly one correct answer — and exact copies are removed.</li>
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
        . If you are a rights holder and want material corrected or removed, tell us which questions or
        which source — we withdraw it within 2 working days while we look into it.
      </p>

      <p style={{ ...S.muted, marginTop: 32 }}>
        See also our <Link href="/terms" style={S.link}>Terms</Link> and{' '}
        <Link href="/privacy" style={S.link}>Privacy Policy</Link>. Last updated: 12 December 2026.
      </p>
    </article>
  )
}
