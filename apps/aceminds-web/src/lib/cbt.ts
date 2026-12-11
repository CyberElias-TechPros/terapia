// CBT API layer — remote (Supabase Edge Function `cbt`) with local demo fallback.
// Remote mode: answer keys never reach the client; scoring happens server-side.
import { supabase } from './supabase'
import { MOCK_TEMPLATE, QUESTIONS, type Question } from './store'
import type { PracticeRecord } from './progress'

export const remote = supabase !== null

const LABELS = ['A', 'B', 'C', 'D', 'E', 'F']

export interface ExamQuestion {
  key: string // sqId (remote) or bank id (local) — used for answers/flags
  bankCode: string // stable bank code for results review
  stem: string
  options: string[]
}

export interface StartedSession {
  sessionId: string
  expiresAt: string
  questions: ExamQuestion[]
  answers: Record<string, number> // key -> option index
}

export interface SubmitOutcome {
  score: number
  total: number
  wrongBankCodes: string[]
  breakdown?: { subjectCode: string; correct: number; total: number }[]
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase!.functions.invoke('cbt', { body })
  if (error) throw new Error(error.message ?? 'CBT function call failed')
  const payload = data as { error?: { message: string } }
  if (payload?.error) throw new Error(payload.error.message)
  return data as T
}

function labelToIndex(label: string): number {
  const i = LABELS.indexOf(label)
  return i >= 0 ? i : 0
}

function toExamQuestions(
  rows: { sqId?: string; bankCode?: string | null; stem: string; options: string[] }[],
): ExamQuestion[] {
  return rows.map((r, i) => ({
    key: r.sqId ?? r.bankCode ?? String(i),
    bankCode: r.bankCode ?? r.sqId ?? String(i),
    stem: r.stem,
    options: r.options,
  }))
}

// ---------- mock ----------

export async function mockStart(): Promise<StartedSession> {
  if (!remote) {
    const start = Date.now()
    const picked = [...QUESTIONS].sort(() => Math.random() - 0.5).slice(0, MOCK_TEMPLATE.questionCount)
    return {
      sessionId: `local-${start}`,
      expiresAt: new Date(start + MOCK_TEMPLATE.durationSeconds * 1000).toISOString(),
      questions: picked.map((q) => ({ key: q.id, bankCode: q.id, stem: q.stem, options: q.options })),
      answers: {},
    }
  }
  const data = await invoke<{
    sessionId: string
    expiresAt: string
    questions: { sqId: string; bankCode: string | null; stem: string; options: string[] }[]
    answers: Record<string, string>
  }>({ action: 'mock-start' })

  const answers: Record<string, number> = {}
  for (const [sqId, label] of Object.entries(data.answers ?? {})) answers[sqId] = labelToIndex(label)

  return {
    sessionId: data.sessionId,
    expiresAt: data.expiresAt,
    questions: toExamQuestions(data.questions),
    answers,
  }
}

export async function mockRestore(): Promise<StartedSession | null> {
  if (!remote) return null
  const data = await invoke<{
    session: {
      sessionId: string
      expiresAt: string
      questions: { sqId: string; bankCode: string | null; stem: string; options: string[] }[]
      answers: Record<string, string>
    } | null
  }>({ action: 'mock-restore' })
  if (!data.session) return null
  const answers: Record<string, number> = {}
  for (const [sqId, label] of Object.entries(data.session.answers ?? {})) {
    answers[sqId] = labelToIndex(label)
  }
  return {
    sessionId: data.session.sessionId,
    expiresAt: data.session.expiresAt,
    questions: toExamQuestions(data.session.questions),
    answers,
  }
}

export async function answerRemote(
  sessionId: string,
  sqId: string,
  choice: number,
): Promise<{ expired: boolean }> {
  const data = await invoke<{ expired?: boolean }>({
    action: 'answer',
    sessionId,
    questionId: sqId,
    choice,
  })
  return { expired: data.expired === true }
}

export async function submitRemote(sessionId: string): Promise<SubmitOutcome> {
  const data = await invoke<SubmitOutcome & { wrongBankCodes?: string[] }>({
    action: 'submit',
    sessionId,
  })
  return {
    score: data.score,
    total: data.total,
    wrongBankCodes: data.wrongBankCodes ?? [],
    breakdown: data.breakdown,
  }
}

// ---------- practice ----------

export interface PracticeQuestion extends ExamQuestion {}

export async function practiceStart(opts: {
  subjectCode?: string
  topicCode?: string
  limit?: number
} = {}): Promise<PracticeQuestion[]> {
  const { subjectCode, topicCode, limit = 10 } = opts
  if (!remote) {
    let pool = QUESTIONS
    if (topicCode) pool = pool.filter((q) => q.topicId === topicCode)
    else if (subjectCode) pool = pool.filter((q) => q.subjectId === subjectCode.toLowerCase())
    return [...pool]
      .sort(() => Math.random() - 0.5)
      .slice(0, limit)
      .map((q) => ({ key: q.id, bankCode: q.id, stem: q.stem, options: q.options }))
  }
  const data = await invoke<{ questions: { bankCode: string | null; stem: string; options: string[] }[] }>({
    action: 'practice-start',
    subjectCode,
    topicCode,
    limit,
  })
  return toExamQuestions(data.questions ?? [])
}

export interface PracticeCheck {
  isCorrect: boolean
  correctIndex: number
  explanation: string
}

export async function practiceCheck(
  bankCode: string,
  choice: number,
  fallback?: Question,
): Promise<PracticeCheck> {
  if (!remote) {
    if (!fallback) throw new Error('Local check requires the source question')
    return {
      isCorrect: fallback.correctIndex === choice,
      correctIndex: fallback.correctIndex,
      explanation: fallback.explanation,
    }
  }
  const data = await invoke<{
    isCorrect: boolean
    correctLabel: string | null
    explanation: string
  }>({ action: 'practice-check', bankCode, choice })
  return {
    isCorrect: data.isCorrect,
    correctIndex: data.correctLabel ? labelToIndex(data.correctLabel) : -1,
    explanation: data.explanation,
  }
}

// ---------- results ----------

export function recordFromMock(
  sessionId: string,
  outcome: SubmitOutcome,
  finishedAt: string,
): PracticeRecord {
  return {
    id: sessionId,
    kind: 'mock',
    subjectId: null,
    score: outcome.score,
    total: outcome.total,
    wrongQuestionIds: outcome.wrongBankCodes,
    finishedAt,
    breakdown: outcome.breakdown,
  }
}
