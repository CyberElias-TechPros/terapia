// Live catalogue switches read from Supabase (public reference tables).
//
// `store.ts` describes every exam the app knows how to run. Whether an exam is actually
// offered to students is decided by data, not by a deploy:
//   - `exam_types.available`  → the exam can be chosen at onboarding
//   - published-question counts → subjects without content are labelled "coming soon"
// Both degrade to the static defaults when Supabase is absent (demo mode) or unreachable.
import { supabase } from './supabase'
import { EXAM_TYPES, SUBJECTS } from './store'

export type ExamAvailability = Record<string, boolean>

export function staticAvailability(): ExamAvailability {
  return Object.fromEntries(EXAM_TYPES.map((e) => [e.id, e.available]))
}

interface ExamTypeRow {
  code: string
  available: boolean
  exam_boards: { code: string } | { code: string }[] | null
}

/** Pure mapping from `exam_types` rows to app exam ids — exported for tests. */
export function availabilityFromRows(rows: ExamTypeRow[]): ExamAvailability {
  // An exam missing from the database is not available, whatever the static default says.
  const out: ExamAvailability = Object.fromEntries(EXAM_TYPES.map((e) => [e.id, false]))
  for (const row of rows) {
    const board = Array.isArray(row.exam_boards) ? row.exam_boards[0] : row.exam_boards
    const exam = EXAM_TYPES.find(
      (e) =>
        e.code.toUpperCase() === String(row.code).toUpperCase() &&
        e.boardCode.toUpperCase() === String(board?.code ?? '').toUpperCase(),
    )
    if (exam) out[exam.id] = row.available === true
  }
  return out
}

export async function fetchExamAvailability(): Promise<ExamAvailability> {
  if (!supabase) return staticAvailability()
  try {
    const { data, error } = await supabase
      .from('exam_types')
      .select('code, available, exam_boards(code)')
    if (error || !data || data.length === 0) return staticAvailability()
    return availabilityFromRows(data as unknown as ExamTypeRow[])
  } catch {
    return staticAvailability()
  }
}

/**
 * Published-question count per subject code (upper-cased), via the
 * `published_question_counts()` RPC (migration 0006). Returns null when the RPC is not
 * deployed yet or the call fails — callers must then show no "coming soon" hints at all
 * rather than guessing.
 */
export async function fetchPublishedCounts(): Promise<Record<string, number> | null> {
  if (!supabase) return null
  try {
    const { data, error } = await supabase.rpc('published_question_counts')
    if (error || !Array.isArray(data)) return null
    const out: Record<string, number> = {}
    for (const row of data as { subject_code: string; question_count: number }[]) {
      out[String(row.subject_code).toUpperCase()] = Number(row.question_count) || 0
    }
    return out
  } catch {
    return null
  }
}

// ---------- subject id translation ----------
//
// `profiles.subjects` is `uuid[]` (subject row ids) in the database, while the app works
// with short stable ids ('eng', 'math', …). These maps translate between the two at the
// auth boundary so nothing else has to know about UUIDs.

export interface SubjectMaps {
  uuidByAppId: Map<string, string>
  appIdByUuid: Map<string, string>
}

/** Pure builder from `subjects(id, code)` rows — exported for tests. */
export function buildSubjectMaps(
  rows: { id: string; code: string }[],
  catalogue: { id: string; code: string }[],
): SubjectMaps {
  const uuidByCode = new Map(rows.map((r) => [String(r.code).toLowerCase(), r.id]))
  const uuidByAppId = new Map<string, string>()
  const appIdByUuid = new Map<string, string>()
  for (const s of catalogue) {
    const uuid = uuidByCode.get(s.code.toLowerCase())
    if (uuid) {
      uuidByAppId.set(s.id, uuid)
      appIdByUuid.set(uuid, s.id)
    }
  }
  return { uuidByAppId, appIdByUuid }
}

let subjectMapsPromise: Promise<SubjectMaps> | null = null

/** Cached for the page lifetime; a failed load is not cached so the next call retries. */
export function loadSubjectMaps(): Promise<SubjectMaps> {
  if (!supabase) return Promise.reject(new Error('Supabase is not configured'))
  if (!subjectMapsPromise) {
    const sb = supabase
    subjectMapsPromise = (async () => {
      const { data, error } = await sb.from('subjects').select('id, code')
      if (error || !data) throw new Error(error?.message ?? 'Could not load subjects')
      return buildSubjectMaps(data as { id: string; code: string }[], SUBJECTS)
    })().catch((e) => {
      subjectMapsPromise = null
      throw e
    })
  }
  return subjectMapsPromise
}
