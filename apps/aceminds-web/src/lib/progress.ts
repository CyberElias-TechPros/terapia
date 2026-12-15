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
  /** Demo mode: the option the learner picked for each wrong question (bank code → index, null = blank). */
  picks?: Record<string, number | null>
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
  /** key -> diagrams shown with the question (optional: most questions have none). */
  pictures?: Record<string, { url: string; alt: string }[]>
  /** key -> paper name for sectioned mocks (optional: older saved exams lack it). */
  subjects?: Record<string, string>
  /** key -> options the learner has crossed out (their own working; never sent anywhere). */
  eliminated?: Record<string, number[]>
  /** Template title shown in the exam bar. */
  title?: string
  answers: Record<string, number | null>
  flagged: string[]
  /** Answers not yet confirmed by the server (key → option index); retried until saved. */
  unsynced?: Record<string, number>
  startedAt: string
  expiresAt: string // server-generated in remote mode
  submittedAt: string | null
}

const RESULTS_KEY = 'aceminds.results'
const EXAM_KEY = 'aceminds.activeExam'
const MISTAKES_KEY = 'aceminds.mistakes'

// Everything saved on the device is kept per account. Phones and café computers are shared:
// one learner's unfinished mock or scores must never show up for the next person who signs in.
let scope: string | null = null

/** Called by the auth layer whenever the signed-in account changes (null = signed out). */
export function setStorageScope(userId: string | null): void {
  scope = userId
  if (typeof window === 'undefined') return
  try {
    // Keys written before per-account storage existed cannot be attributed to anyone.
    localStorage.removeItem(RESULTS_KEY)
    localStorage.removeItem(EXAM_KEY)
  } catch {
    /* storage unavailable (private mode) */
  }
}

function key(base: string): string | null {
  return scope ? `${base}:${scope}` : null
}

function read(base: string): string | null {
  const k = key(base)
  if (!k || typeof window === 'undefined') return null
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}

/** Never throws: a full or blocked storage must not break an exam in progress. */
function write(base: string, value: string | null): void {
  const k = key(base)
  if (!k || typeof window === 'undefined') return
  try {
    if (value === null) localStorage.removeItem(k)
    else localStorage.setItem(k, value)
  } catch {
    /* quota exceeded or storage blocked — the server copy remains the source of truth */
  }
}

export function loadResults(): PracticeRecord[] {
  try {
    const parsed = JSON.parse(read(RESULTS_KEY) ?? '[]')
    return Array.isArray(parsed) ? (parsed as PracticeRecord[]) : []
  } catch {
    return []
  }
}

export function saveResult(record: PracticeRecord): void {
  const all = [record, ...loadResults().filter((r) => r.id !== record.id)].slice(0, 50)
  write(RESULTS_KEY, JSON.stringify(all))
}

export function loadExamState(): ExamState | null {
  try {
    const raw = read(EXAM_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as ExamState
    if (!s || !Array.isArray(s.questionKeys) || s.questionKeys.length === 0) return null
    return s.submittedAt ? null : s
  } catch {
    return null
  }
}

export function saveExamState(state: ExamState): void {
  write(EXAM_KEY, JSON.stringify(state))
}

export function clearExamState(): void {
  write(EXAM_KEY, null)
}

// ---------- demo mode: wrong answers not yet put right (the server keeps these when signed in)

export interface LocalMistake {
  /** When it was last answered wrongly. */
  at: string
  times: number
  source: 'mock' | 'practice'
}

export function loadLocalMistakes(): Record<string, LocalMistake> {
  try {
    const parsed = JSON.parse(read(MISTAKES_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, LocalMistake>) : {}
  } catch {
    return {}
  }
}

/** A wrong answer goes on the list; a right answer in practice takes it off. */
export function noteLocalAnswer(bankCode: string, correct: boolean, source: 'mock' | 'practice'): void {
  const all = loadLocalMistakes()
  if (correct) {
    if (source !== 'practice' || !all[bankCode]) return
    delete all[bankCode]
  } else {
    all[bankCode] = { at: new Date().toISOString(), times: (all[bankCode]?.times ?? 0) + 1, source }
  }
  write(MISTAKES_KEY, JSON.stringify(all))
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
