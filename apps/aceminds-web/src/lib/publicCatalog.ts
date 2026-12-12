// Server-side reads for the public, crawlable catalogue pages (/topics, /topics/[code],
// sitemap). Uses the anon key over REST so it works at build time without supabase-js.
//
// The database holds some import leftovers (course-code "subjects", catch-all topics).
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

/** University course codes imported as topics, e.g. `acc407credi`, `bio304`. */
const COURSE_CODE = /^[a-z][a-z0-9]{2}\d{3}/i

/** Pure filter — exported for tests. */
export function isPublicTopic(code: string, name: string, subjectSlug: string): boolean {
  const c = code.toLowerCase()
  if (!name.trim()) return false
  if (COURSE_CODE.test(c)) return false
  // "<subject>-gen-…" buckets are unsorted catch-alls, not syllabus topics.
  if (c.includes('-gen-') || c.endsWith('-gen') || c.endsWith('-general')) return false
  // A topic whose prefix names a *different* known subject was misfiled by an importer…
  const prefix = c.split('-')[0]
  if (prefix !== subjectSlug && MISFILED.has(c)) return false
  return true
}

/** …but prefixes are inconsistent (che-/chm-), so only hide the ones verified as wrong. */
const MISFILED = new Set([
  'crk-islamic-history',
  'crk-quran',
  'com-crop-production',
  'com-nigerian-government',
  'com-political-concepts',
  'com-company-accounts',
  'acc-financial-economics',
])

export async function getPublicCatalog(): Promise<PublicCatalog> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return { subjects: [], topics: [] }
  try {
    const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
    const [subjectsRes, topicsRes] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/subjects?select=id,code,name&order=name`, { headers, cache: 'force-cache' }),
      // PostgREST caps a response at 1,000 rows by default; ask for the range explicitly.
      fetch(`${SUPABASE_URL}/rest/v1/topics?select=code,name,subject_id&order=name&limit=5000`, {
        headers,
        cache: 'force-cache',
      }),
    ])
    const rawSubjects: { id: string; code: string; name: string }[] = subjectsRes.ok ? await subjectsRes.json() : []
    const rawTopics: { code: string; name: string; subject_id: string }[] = topicsRes.ok ? await topicsRes.json() : []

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
  } catch {
    // Build-time network limits must not break the build; pages render their empty state.
    return { subjects: [], topics: [] }
  }
}

export function subjectsOfExam(catalog: PublicCatalog, exam: ExamType): PublicSubject[] {
  return catalog.subjects.filter((s) => exam.subjectIds.includes(s.appSubject.id))
}

export function examsOfSubject(subject: PublicSubject): ExamType[] {
  return EXAM_TYPES.filter((e) => e.subjectIds.includes(subject.appSubject.id))
}
