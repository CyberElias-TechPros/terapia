// CBT API layer — remote (Supabase Edge Function `cbt`) with local demo fallback.
// Remote mode: answer keys never reach the client; scoring happens server-side.
import { supabase } from './supabase'
import { MOCK_TEMPLATE, QUESTIONS, type Question } from './store'
import type { PracticeRecord } from './progress'

export const remote = supabase !== null

const LABELS = ['A', 'B', 'C', 'D', 'E', 'F']

/** Error carrying the server error code (e.g. 'practice_limit', 'mock_limit'). */
export class CbtError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = 'CbtError'
    this.code = code
  }
}

export interface ExamQuestion {
  key: string // sqId (remote) or bank id (local) — used for answers/flags
  bankCode: string // stable bank code for results review
  stem: string
  options: string[]
  /** Paper this question belongs to in a sectioned mock (absent on legacy sessions). */
  subjectName?: string | null
}

/** What the learner's next mock looks like — shown before they press Start. */
export interface MockInfo {
  title: string
  questionCount: number
  /** Size of the full paper; larger than `questionCount` while the bank is still filling up. */
  plannedQuestions: number
  durationSeconds: number
  sections: { code: string; name: string; questions: number; available: number }[]
  mocksRemainingToday: number // -1 = unlimited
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

export interface PracticeStartResult {
  questions: PracticeQuestion[]
  setId: string | null
  remainingToday: number // -1 = unlimited
}

export interface MePayload {
  plan: { code: string; entitlements: Record<string, unknown> }
  limits: {
    practiceRemainingToday: number
    mocksRemainingToday: number
    practiceUsedToday: number
    mocksUsedToday: number
  }
  subscription: { status: string; currentPeriodEnd: string } | null
}

export interface StatsPayload {
  plan: { code: string; entitlements: Record<string, unknown> }
  limits: { practiceRemainingToday: number; mocksRemainingToday: number }
  totals: {
    answered: number
    correct: number
    accuracy: number
    mockCount: number
    bestPercent: number
    setsCount: number
    todayAnswered: number
  }
  streak: { current: number; longest: number }
  week: { day: string; count: number }[]
  subjects: { code: string; name: string; correct: number; total: number; accuracy: number }[]
  weakTopics: { code: string; name: string; subject: string; correct: number; total: number; accuracy: number }[] | null
  recentResults: {
    sessionId: string
    score: number
    total: number
    percent: number
    submittedAt: string
    auto: boolean
  }[]
  lastPracticeSet: { setId: string; correct: number; total: number; at: string } | null
  advanced: boolean
}

export interface ResultDetail {
  sessionId: string
  score: number
  total: number
  durationSeconds: number | null
  submittedAt: string | null
  auto: boolean
  questions: {
    position: number
    bankCode: string | null
    stem: string
    options: { label: string; content: string; correct: boolean }[]
    selectedLabel: string | null
    correctLabel: string | null
    isCorrect: boolean
    explanation: string
  }[]
}

export interface WrongQuestion {
  bankCode: string | null
  stem: string
  options: { label: string; content: string; correct: boolean }[]
  selectedLabel: string | null
  correctLabel: string | null
  explanation: string
  answeredAt: string
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase!.functions.invoke('cbt', { body })
  if (error) throw new CbtError('network', error.message ?? 'CBT function call failed')
  const payload = data as { error?: { code?: string; message: string } }
  if (payload?.error) throw new CbtError(payload.error.code ?? 'error', payload.error.message)
  return data as T
}

function labelToIndex(label: string): number {
  const i = LABELS.indexOf(label)
  return i >= 0 ? i : 0
}

type RemoteQuestion = {
  sqId?: string
  bankCode?: string | null
  stem: string
  options: string[]
  subjectName?: string | null
}

function toExamQuestions(rows: RemoteQuestion[]): ExamQuestion[] {
  return rows.map((r, i) => ({
    key: r.sqId ?? r.bankCode ?? String(i),
    bankCode: r.bankCode ?? r.sqId ?? String(i),
    stem: r.stem,
    options: r.options,
    subjectName: r.subjectName ?? null,
  }))
}

/**
 * Describes the next mock. Throws `CbtError` when the server says a mock cannot start
 * (e.g. `no_template`, `no_subjects`); resolves `null` when the deployed function predates
 * this action or the network is down, so the caller can show a neutral card instead.
 */
export async function mockInfo(): Promise<MockInfo | null> {
  if (!remote) {
    return {
      title: MOCK_TEMPLATE.title,
      questionCount: Math.min(MOCK_TEMPLATE.questionCount, QUESTIONS.length),
      plannedQuestions: MOCK_TEMPLATE.questionCount,
      durationSeconds: MOCK_TEMPLATE.durationSeconds,
      sections: [],
      mocksRemainingToday: -1,
    }
  }
  try {
    return await invoke<MockInfo>({ action: 'mock-info' })
  } catch (e) {
    const code = (e as CbtError)?.code
    if (code === 'unknown_action' || code === 'network' || code === 'internal') return null
    throw e
  }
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
    questions: RemoteQuestion[]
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
      questions: RemoteQuestion[]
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
} = {}): Promise<PracticeStartResult> {
  const { subjectCode, topicCode, limit = 10 } = opts
  if (!remote) {
    let pool = QUESTIONS
    if (topicCode) pool = pool.filter((q) => q.topicId === topicCode)
    else if (subjectCode) pool = pool.filter((q) => q.subjectId === subjectCode.toLowerCase())
    return {
      questions: [...pool]
        .sort(() => Math.random() - 0.5)
        .slice(0, limit)
        .map((q) => ({ key: q.id, bankCode: q.id, stem: q.stem, options: q.options })),
      setId: `local-${Date.now()}`,
      remainingToday: -1,
    }
  }
  const data = await invoke<{
    questions: { bankCode: string | null; stem: string; options: string[] }[]
    setId: string | null
    remainingToday: number
  }>({
    action: 'practice-start',
    subjectCode,
    topicCode,
    limit,
  })
  return {
    questions: toExamQuestions(data.questions ?? []),
    setId: data.setId ?? null,
    remainingToday: data.remainingToday ?? -1,
  }
}

export interface PracticeCheck {
  isCorrect: boolean
  correctIndex: number
  explanation: string
}

export async function practiceCheck(
  bankCode: string,
  choice: number,
  setId: string | null,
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
  }>({ action: 'practice-check', bankCode, choice, setId })
  return {
    isCorrect: data.isCorrect,
    correctIndex: data.correctLabel ? labelToIndex(data.correctLabel) : -1,
    explanation: data.explanation,
  }
}

// ---------- account / analytics ----------

export async function getMe(): Promise<MePayload> {
  return invoke<MePayload>({ action: 'me' })
}

export async function getStats(): Promise<StatsPayload> {
  return invoke<StatsPayload>({ action: 'stats' })
}

export async function getTopics(subjectCode: string): Promise<{ code: string; name: string; count: number }[]> {
  const data = await invoke<{ topics: { code: string; name: string; count: number }[] }>({
    action: 'topics',
    subjectCode,
  })
  return data.topics ?? []
}

export async function getResult(sessionId: string): Promise<ResultDetail> {
  return invoke<ResultDetail>({ action: 'result-get', sessionId })
}

export async function getPracticeReview(setId: string | null): Promise<{ wrong: WrongQuestion[] }> {
  return invoke<{ wrong: WrongQuestion[] }>({ action: 'practice-review', setId })
}

export async function reportQuestion(
  bankCode: string,
  reason: string,
  detail = '',
): Promise<{ ok: boolean; duplicate?: boolean }> {
  return invoke<{ ok: boolean; duplicate?: boolean }>({ action: 'report', bankCode, reason, detail })
}

export async function startCheckout(planCode: string): Promise<{
  authorizationUrl: string
  reference: string
  plan: string
  amountKobo: number
}> {
  return invoke({ action: 'checkout', planCode })
}

/**
 * Ask the server to confirm a payment with Paystack now (on return from checkout) rather
 * than waiting for the webhook. Resolves `null` if the check itself could not run.
 */
export async function verifyCheckout(reference: string): Promise<'success' | 'pending' | 'failed' | null> {
  try {
    const res = await invoke<{ status: 'success' | 'pending' | 'failed' }>({ action: 'checkout-verify', reference })
    return res.status
  } catch {
    return null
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
