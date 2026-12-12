// Local persistence for demo mode + exam session autosave (docs/01-aceminds-prd.md §5)

export interface PracticeRecord {
  id: string
  kind: 'practice' | 'mock'
  subjectId: string | null
  score: number
  total: number
  wrongQuestionIds: string[] // bank codes (e.g. q-eng-1)
  finishedAt: string
  /** Server-provided subject breakdown (remote mode). */
  breakdown?: { subjectCode: string; correct: number; total: number }[]
}

/** Client-side exam state — autosaved locally so refresh/kill never loses answers.
 *  In remote mode the same answers are mirrored to the server via the cbt function. */
export interface ExamState {
  sessionId: string
  isRemote: boolean
  templateId: string
  questionKeys: string[] // display keys (sqId or bank code)
  bankCodes: Record<string, string> // key -> bank code (results review)
  stems: Record<string, string>
  options: Record<string, string[]>
  /** key -> paper name for sectioned mocks (optional: older saved exams lack it). */
  subjects?: Record<string, string>
  /** Template title shown in the exam bar. */
  title?: string
  answers: Record<string, number | null>
  flagged: string[]
  startedAt: string
  expiresAt: string // server-generated in remote mode
  submittedAt: string | null
}

const RESULTS_KEY = 'aceminds.results'
const EXAM_KEY = 'aceminds.activeExam'

export function loadResults(): PracticeRecord[] {
  try {
    return JSON.parse(localStorage.getItem(RESULTS_KEY) ?? '[]') as PracticeRecord[]
  } catch {
    return []
  }
}

export function saveResult(record: PracticeRecord): void {
  const all = [record, ...loadResults()].slice(0, 50)
  localStorage.setItem(RESULTS_KEY, JSON.stringify(all))
}

export function loadExamState(): ExamState | null {
  try {
    const raw = localStorage.getItem(EXAM_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as ExamState
    return s.submittedAt ? null : s
  } catch {
    return null
  }
}

export function saveExamState(state: ExamState): void {
  localStorage.setItem(EXAM_KEY, JSON.stringify(state))
}

export function clearExamState(): void {
  localStorage.removeItem(EXAM_KEY)
}

/** Weekly activity counts for the dashboard (last 7 days). */
export function weeklyActivity(): { day: string; count: number }[] {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const now = new Date()
  const counts = Array.from({ length: 7 }, () => 0)
  for (const r of loadResults()) {
    const d = new Date(r.finishedAt)
    const diff = Math.floor((now.getTime() - d.getTime()) / 86400000)
    if (diff >= 0 && diff < 7) counts[6 - diff] += 1
  }
  return counts.map((count, i) => ({ day: days[(now.getDay() - 6 + i + 7) % 7], count }))
}
