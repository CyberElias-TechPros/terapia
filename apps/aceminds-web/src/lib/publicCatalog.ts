// Server-side reads for the public, crawlable catalogue pages (/topics, /topics/[code],
// sitemap). Uses the anon key over REST so it works at build time without supabase-js.
//
// Public pages only ever show what the app catalogue in store.ts knows about, so a messy
// import can never leak thin or mislabelled pages into search results.
import { EXAM_TYPES, SUBJECTS, getSubjectByCode, type ExamType, type Subject } from './store'

export const SITE_URL = 'https://aceminds.name.ng'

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
}

export interface PublicTopic {
  code: string
  name: string
  subjectId: string
}

export interface PublicCatalog {
  subjects: PublicSubject[]
  topics: PublicTopic[]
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
}

/** Pure filter — exported for tests. */
export function isPublicTopic(code: string, name: string, subjectSlug: string): boolean {
  const c = code.toLowerCase()
  if (!name.trim()) return false
  // A course paper under a school subject is an import leftover; under a university
  // subject it is exactly what the page should list.
  if (COURSE_CODE.test(c) && !UNIVERSITY_SUBJECTS.has(subjectSlug)) return false
  // "<subject>-gen-…" buckets are unsorted catch-alls, not syllabus topics.
  if (c.includes('-gen-') || c.endsWith('-gen') || c.endsWith('-general')) return false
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

export async function getPublicCatalog(): Promise<PublicCatalog> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return { subjects: [], topics: [] }
  try {
    const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
    const next = { revalidate: CATALOG_MAX_AGE }
    const [subjectsRes, topicsRes] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/subjects?select=id,code,name&order=name`, { headers, next }),
      // PostgREST caps a response at 1,000 rows by default; ask for the range explicitly.
      fetch(`${SUPABASE_URL}/rest/v1/topics?select=code,name,subject_id&order=name&limit=5000`, { headers, next }),
    ])
    if (!subjectsRes.ok || !topicsRes.ok) {
      throw new Error(`catalogue read failed (subjects ${subjectsRes.status}, topics ${topicsRes.status})`)
    }
    const rawSubjects: { id: string; code: string; name: string }[] = await subjectsRes.json()
    const rawTopics: { code: string; name: string; subject_id: string }[] = await topicsRes.json()
    if (rawSubjects.length === 0) throw new Error('catalogue read returned no subjects')

    const subjects: PublicSubject[] = []
    for (const row of rawSubjects) {
      const appSubject = getSubjectByCode(row.code)
      if (!appSubject) continue // junk / unknown subject → never public
      subjects.push({ id: row.id, slug: row.code.toLowerCase(), code: row.code, name: appSubject.name, appSubject })
    }
    // Catalogue order, not database order.
    subjects.sort((a, b) => SUBJECTS.indexOf(a.appSubject) - SUBJECTS.indexOf(b.appSubject))

    const slugById = new Map(subjects.map((s) => [s.id, s.slug]))
    const topics: PublicTopic[] = []
    for (const t of rawTopics) {
      const slug = slugById.get(t.subject_id)
      if (!slug || !isPublicTopic(t.code, t.name, slug)) continue
      topics.push({ code: t.code, name: t.name, subjectId: t.subject_id })
    }
    return { subjects, topics }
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
