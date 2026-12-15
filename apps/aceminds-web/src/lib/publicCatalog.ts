// Server-side reads for the public, crawlable catalogue pages (/topics, /topics/[code],
// sitemap). Uses the anon key over REST so it works at build time without supabase-js.
//
// Public pages only ever show what the app catalogue in store.ts knows about, so a messy
// import can never leak thin or mislabelled pages into search results.
import { EXAM_TYPES, SUBJECTS, getSubjectByCode, type ExamType, type Subject } from './store'

import { SITE_URL } from './site'

export { SITE_URL }

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export interface PublicSubject {
  /** Database row id. */
  id: string
  /** Lower-case URL slug (the database code, lower-cased). */
  slug: string
  code: string
  name: string
  appSubject: Subject
  /**
   * Live (published) questions in this subject, across every exam. Absent when the count
   * is not known; pages must then say nothing about numbers rather than guess.
   */
  count?: SubjectCount
}

export interface SubjectCount {
  objective: number
  theory: number
  total: number
}

export interface PublicTopic {
  code: string
  name: string
  subjectId: string
  /** Live questions in the topic; absent when the database cannot say yet (before migration 0012). */
  count?: number
}

export interface PublicCatalog {
  subjects: PublicSubject[]
  topics: PublicTopic[]
  /** Live questions across the public subjects; absent when not known. */
  totals?: SubjectCount
}

/** University course codes used as topic codes, e.g. `acc407credi`, `bio304`, `gst101`. */
const COURSE_CODE = /^[a-z][a-z0-9]{2}\d{3}/i

/** The subjects where a course code IS the topic (University courses exam). */
const UNIVERSITY_SUBJECTS = new Set(['gst', 'unc'])

/**
 * Topics an importer filed under the wrong subject, and where they belong.
 * `ops/bank-repair.sql` moves them; until it has run they stay off the public pages.
 */
const BELONGS_TO: Record<string, string> = {
  'crk-islamic-history': 'isl',
  'crk-quran': 'isl',
  'com-crop-production': 'agr',
  'com-nigerian-government': 'gov',
  'com-political-concepts': 'gov',
  'com-company-accounts': 'acc',
  'acc-financial-economics': 'eco',
  'com-financial-economics': 'eco',
  'com-microeconomics': 'eco',
  'com-financial-accounting': 'acc',
  'ins-financial-economics': 'eco',
}

/** "<exam>-<subject>" with nothing after it ("waec-bio", "jamb-ara"): a whole paper, not a topic. */
const WHOLE_PAPER = /^(jamb|utme|waec|neco|ssce)-[a-z]{2,6}$/

/** Pure filter — exported for tests. */
export function isPublicTopic(code: string, name: string, subjectSlug: string): boolean {
  const c = code.toLowerCase()
  if (!name.trim()) return false
  // A course paper under a school subject is an import leftover; under a university
  // subject it is exactly what the page should list.
  if (COURSE_CODE.test(c) && !UNIVERSITY_SUBJECTS.has(subjectSlug)) return false
  // "<subject>-gen-…" buckets are unsorted catch-alls, not syllabus topics.
  if (c === 'gen' || c.includes('-gen-') || c.endsWith('-gen') || c.endsWith('-general')) return false
  if (WHOLE_PAPER.test(c)) return false
  // Scraped page slugs ("exampast-…-past-questions-and-answers") name where a paper came
  // from, not what it teaches.
  if (c.startsWith('exampast-') || c.endsWith('-past-questions-and-answers')) return false
  const home = BELONGS_TO[c]
  if (home && home !== subjectSlug) return false
  return true
}

/**
 * How long the public pages and the sitemap keep one reading of the catalogue, in seconds.
 * After that the next visit reads the database again, so a new or moved topic shows up
 * without a redeploy. (The pages' own `revalidate` export must be a literal; keep in step.)
 */
export const CATALOG_MAX_AGE = 21600

/** True while `next build` is running. */
const BUILDING = process.env.NEXT_PHASE === 'phase-production-build'

const PAGE = 1000

/**
 * When the per-topic count was last found missing (a database without migration 0012).
 * A failed read is not kept by Next's cache, so without this every page render would ask
 * again — thousands of wasted requests in one build.
 */
let topicCountsMissingAt = 0
const TOPIC_COUNTS_RETRY_MS = 10 * 60 * 1000

/**
 * Read every row of a list, a page at a time. Supabase caps one response at 1,000 rows
 * whatever `limit` asks for, so a single request can silently drop the rest. `url` must
 * carry an `order` so the pages do not overlap. Returns null if any page fails.
 */
async function readAll<T>(url: string, init: RequestInit & { next?: { revalidate: number } }): Promise<T[] | null> {
  const out: T[] = []
  for (let page = 0; page < 20; page++) {
    const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}limit=${PAGE}&offset=${page * PAGE}`, init).catch(() => null)
    if (!res?.ok) return null
    const rows: unknown = await res.json().catch(() => null)
    if (!Array.isArray(rows)) return null
    out.push(...(rows as T[]))
    if (rows.length < PAGE) break
  }
  return out
}

export async function getPublicCatalog(): Promise<PublicCatalog> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return { subjects: [], topics: [] }
  try {
    const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
    const next = { revalidate: CATALOG_MAX_AGE }
    const [subjectsRes, allTopics, countsRes, allTopicCounts] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/subjects?select=id,code,name&order=name`, { headers, next }),
      readAll<{ code: string; name: string; subject_id: string }>(
        `${SUPABASE_URL}/rest/v1/topics?select=code,name,subject_id&order=name,id`,
        { headers, next },
      ),
      // The database's own public count of live questions per subject (migration 0007).
      fetch(`${SUPABASE_URL}/rest/v1/rpc/published_question_split`, { headers, next }),
      // Live questions per topic (migration 0012). Optional: without it every topic is listed.
      Date.now() - topicCountsMissingAt < TOPIC_COUNTS_RETRY_MS
        ? null
        : readAll<{ topic_code: string; objective_count: number; theory_count: number }>(
            `${SUPABASE_URL}/rest/v1/rpc/public_topic_counts?order=topic_code,subject_code`,
            { headers, next },
          ).then((rows) => {
            if (!rows) topicCountsMissingAt = Date.now()
            return rows
          }),
    ])
    if (!subjectsRes.ok || !allTopics || !countsRes.ok) {
      throw new Error(
        `catalogue read failed (subjects ${subjectsRes.status}, topics ${allTopics ? 'ok' : 'failed'}, counts ${countsRes.status})`,
      )
    }
    const rawSubjects: { id: string; code: string; name: string }[] = await subjectsRes.json()
    const rawTopics = allTopics.filter((t) => typeof t.code === 'string' && t.code !== '')
    if (rawSubjects.length === 0) throw new Error('catalogue read returned no subjects')
    const rawCounts: { subject_code: string; objective_count: number; theory_count: number }[] = await countsRes.json()
    if (!Array.isArray(rawCounts) || rawCounts.length === 0) throw new Error('catalogue read returned no question counts')
    const countByCode = new Map<string, SubjectCount>()
    for (const r of rawCounts) {
      const objective = Number(r.objective_count) || 0
      const theory = Number(r.theory_count) || 0
      countByCode.set(String(r.subject_code).toUpperCase(), { objective, theory, total: objective + theory })
    }
    const totals: SubjectCount = { objective: 0, theory: 0, total: 0 }

    const subjects: PublicSubject[] = []
    for (const row of rawSubjects) {
      const appSubject = getSubjectByCode(row.code)
      if (!appSubject) continue // junk / unknown subject → never public
      // A subject with no live questions has nothing to practise: no public page, no sitemap
      // entry. It appears by itself at the next refresh after questions are published.
      const count = countByCode.get(row.code.toUpperCase())
      if (!count || count.total === 0) continue
      totals.objective += count.objective
      totals.theory += count.theory
      totals.total += count.total
      subjects.push({ id: row.id, slug: row.code.toLowerCase(), code: row.code, name: appSubject.name, appSubject, count })
    }
    // Catalogue order, not database order.
    subjects.sort((a, b) => SUBJECTS.indexOf(a.appSubject) - SUBJECTS.indexOf(b.appSubject))

    // Topic code → live questions. Null when the database has no such function yet, or the
    // read failed: then topics are listed as before, with no counts.
    let liveByTopic: Map<string, number> | null = null
    if (allTopicCounts && allTopicCounts.length > 0) {
      liveByTopic = new Map()
      for (const r of allTopicCounts) {
        liveByTopic.set(String(r.topic_code), (Number(r.objective_count) || 0) + (Number(r.theory_count) || 0))
      }
    }

    const slugById = new Map(subjects.map((s) => [s.id, s.slug]))
    const topics: PublicTopic[] = []
    for (const t of rawTopics) {
      const slug = slugById.get(t.subject_id)
      if (!slug || !isPublicTopic(t.code, t.name, slug)) continue
      const count = liveByTopic ? (liveByTopic.get(t.code) ?? 0) : undefined
      // A topic with nothing published has nothing to practise: leave it off the page.
      if (count === 0) continue
      topics.push({ code: t.code, name: t.name, subjectId: t.subject_id, ...(count === undefined ? {} : { count }) })
    }
    return { subjects, topics, totals }
  } catch (err) {
    // Build-time network limits must not break the build; pages render their empty state
    // and fill in at the first refresh.
    if (BUILDING) {
      console.warn('publicCatalog: could not read the catalogue during the build —', err)
      return { subjects: [], topics: [] }
    }
    // On a live site, fail the refresh instead: Next then keeps serving the last good page
    // and sitemap. Returning an empty catalogue here would turn every topic page into a 404
    // and empty the sitemap until the next refresh.
    throw err
  }
}

export function subjectsOfExam(catalog: PublicCatalog, exam: ExamType): PublicSubject[] {
  return catalog.subjects.filter((s) => exam.subjectIds.includes(s.appSubject.id))
}

export function examsOfSubject(subject: PublicSubject): ExamType[] {
  return EXAM_TYPES.filter((e) => e.subjectIds.includes(subject.appSubject.id))
}
