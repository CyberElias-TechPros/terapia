// CBT API layer — remote (Supabase Edge Function `cbt`) with local demo fallback.
// Remote mode: answer keys never reach the client; scoring happens server-side.
import { supabase } from './supabase'
import { MOCK_TEMPLATE, QUESTIONS, type Question, SUBJECTS, TOPICS } from './store'
import { loadLocalMistakes, type PracticeRecord } from './progress'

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

/** A diagram or drawing that belongs to a question. */
export interface QuestionPicture {
  url: string
  /** What the picture shows, for screen readers and for when the file does not load. */
  alt: string
}

/**
 * Keep only pictures the app may show: a web address on https or on this site, at most
 * four per question. Anything else the server sends is dropped.
 */
export function cleanPictures(value: unknown): QuestionPicture[] | undefined {
  if (!Array.isArray(value)) return undefined
  const out: QuestionPicture[] = []
  for (const item of value) {
    const url = typeof item?.url === 'string' ? item.url : ''
    const local = url.startsWith('/') && !url.startsWith('//')
    const dev = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(url)
    if (!local && !dev && !url.startsWith('https://')) continue
    out.push({ url, alt: typeof item?.alt === 'string' ? item.alt.slice(0, 300) : '' })
    if (out.length === 4) break
  }
  return out.length ? out : undefined
}

function withCleanPictures<T extends { pictures?: unknown }>(q: T): T & { pictures?: QuestionPicture[] } {
  return { ...q, pictures: cleanPictures(q.pictures) }
}

export interface ExamQuestion {
  key: string // sqId (remote) or bank id (local) — used for answers/flags
  bankCode: string // stable bank code for results review
  stem: string
  options: string[]
  pictures?: QuestionPicture[]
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
  /** `single_subject` = one paper per sitting, chosen from `choices`. */
  mode?: 'fixed' | 'profile_subjects' | 'single_subject' | 'legacy'
  /** Papers the learner can choose between (single-subject exams only). */
  choices?: { code: string; name: string; questions: number; available: number }[]
  selectedSubject?: string | null
}

export interface StartedSession {
  sessionId: string
  /** Template title, when the server sends it. */
  title?: string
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
  /** Mistakes drill only: wrong answers still open in the part drilled (this set included). */
  mistakesLeft?: number
}

/** A wrong answer the learner has not yet put right. */
export interface MistakeItem {
  bankCode: string
  stem: string
  pictures?: QuestionPicture[]
  subjectCode: string
  subjectName: string
  topic: string | null
  lastWrongAt: string
  timesWrong: number
  source: 'mock' | 'practice'
}

export interface MistakeList {
  total: number
  subjects: { code: string; name: string; count: number }[]
  /** The newest few, without answers. */
  items: MistakeItem[]
  remainingToday: number // -1 = unlimited
}

export interface MePayload {
  plan: { code: string; entitlements: Record<string, unknown> }
  limits: {
    practiceRemainingToday: number
    mocksRemainingToday: number
    practiceUsedToday: number
    mocksUsedToday: number
    /** Absent until the server function with theory practice is deployed. */
    theoryRemainingToday?: number
    theoryUsedToday?: number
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
  weakTopics:
    | { code: string; name: string; subject: string; subjectCode?: string | null; correct: number; total: number; accuracy: number }[]
    | null
  recentResults: {
    sessionId: string
    score: number
    total: number
    percent: number
    submittedAt: string
    auto: boolean
    /** Per-paper scores (absent on an older server). */
    breakdown?: { subjectCode: string; correct: number; total: number }[]
  }[]
  lastPracticeSet: { setId: string; correct: number; total: number; at: string } | null
  advanced: boolean
  /** Self-marked theory practice (absent on an older server). */
  theory?: { revealed: number; gotIt: number; partly: number; missed: number }
  /** Wrong answers not yet put right (absent on an older server). */
  mistakes?: { open: number }
}

export interface ResultDetail {
  sessionId: string
  score: number
  total: number
  durationSeconds: number | null
  submittedAt: string | null
  auto: boolean
  /** Per-paper score (absent on results from an older server). */
  breakdown?: { subjectCode: string; subjectName: string; correct: number; total: number }[]
  title?: string | null
  /** The mock sat before this one (absent on an older server, null when there is none). */
  previous?: {
    sessionId: string
    score: number
    total: number
    breakdown: { subjectCode: string; correct: number; total: number }[]
  } | null
  /** Wrong answers of this mock not yet put right in practice (absent on an older server). */
  retryable?: number
  questions: {
    position: number
    bankCode: string | null
    subjectName?: string | null
    stem: string
    pictures?: QuestionPicture[]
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
  pictures?: QuestionPicture[]
  options: { label: string; content: string; correct: boolean }[]
  selectedLabel: string | null
  correctLabel: string | null
  explanation: string
  answeredAt: string
}

type UnauthorizedHandler = () => void
let onUnauthorized: UnauthorizedHandler | null = null

/** Lets the auth layer react when the server says the session is no longer valid. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler
}

/** Plain-language text for failures that carry no message a learner should read. */
const FALLBACK_MESSAGES: Record<string, string> = {
  network: "We couldn't reach AceMinds. Check your connection and try again.",
  unauthorized: 'Your session has ended. Please sign in again.',
  server: 'Something went wrong on our side. Please try again in a moment.',
}

/**
 * Turn a failed `functions.invoke` into a `CbtError` that keeps the server's own code.
 *
 * supabase-js reports every non-2xx reply as a generic "non-2xx status code" error and
 * hides the JSON body in `error.context` (the Response). Without unpacking it, a daily
 * limit, a missing mock template and a real outage would all look the same to the app.
 */
export async function toCbtError(error: unknown): Promise<CbtError> {
  const context = (error as { context?: unknown } | null)?.context
  const isResponse = typeof Response !== 'undefined' && context instanceof Response
  if (!isResponse) {
    // The request never got an answer: offline, DNS, CORS, timeout.
    return new CbtError('network', FALLBACK_MESSAGES.network)
  }
  const res = context as Response
  let body: { error?: { code?: string; message?: string } | string; message?: string } | null = null
  try {
    body = await res.clone().json()
  } catch {
    body = null
  }
  const inner = body && typeof body.error === 'object' && body.error ? body.error : null
  if (inner?.code === 'unknown_action') {
    // The web app is ahead of the deployed server function.
    return new CbtError('unavailable', 'This is not switched on yet. Please try again later.')
  }
  if (inner?.code) {
    const internal = res.status >= 500 && inner.code !== 'payments_not_configured'
    return new CbtError(inner.code, internal ? FALLBACK_MESSAGES.server : inner.message || FALLBACK_MESSAGES.server)
  }
  // No app-level body: the platform answered (function missing, gateway auth, crash).
  if (res.status === 401 || res.status === 403) return new CbtError('unauthorized', FALLBACK_MESSAGES.unauthorized)
  if (res.status === 404) return new CbtError('unavailable', FALLBACK_MESSAGES.server)
  return new CbtError('server', FALLBACK_MESSAGES.server)
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  // Demo mode has no server. Callers that can work on-device check `remote` first; anything
  // else gets a clear error instead of a crash.
  if (!supabase) throw new CbtError('demo', 'This is not available in demo mode.')
  let result: { data: unknown; error: unknown }
  try {
    result = await supabase.functions.invoke('cbt', { body })
  } catch (e) {
    throw await toCbtError(e)
  }
  if (result.error) {
    const err = await toCbtError(result.error)
    if (err.code === 'unauthorized') onUnauthorized?.()
    throw err
  }
  const payload = result.data as { error?: { code?: string; message: string } } | null
  if (payload?.error) throw new CbtError(payload.error.code ?? 'error', payload.error.message)
  return result.data as T
}

/** True when the failure is the connection or the service, not something the learner did. */
export function isOutage(e: unknown): boolean {
  const code = (e as CbtError | null)?.code
  return code === 'network' || code === 'server' || code === 'unavailable' || code === 'internal'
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
  pictures?: unknown
  subjectName?: string | null
}

function toExamQuestions(rows: RemoteQuestion[]): ExamQuestion[] {
  return rows.map((r, i) => ({
    key: r.sqId ?? r.bankCode ?? String(i),
    bankCode: r.bankCode ?? r.sqId ?? String(i),
    stem: r.stem,
    options: r.options,
    subjectName: r.subjectName ?? null,
    pictures: cleanPictures(r.pictures),
  }))
}

/**
 * Describes the next mock. Throws `CbtError` when the server says a mock cannot start
 * (e.g. `no_template`, `no_subjects`); resolves `null` when the deployed function predates
 * this action or the network is down, so the caller can show a neutral card instead.
 */
export async function mockInfo(subjectCode?: string): Promise<MockInfo | null> {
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
    return await invoke<MockInfo>({ action: 'mock-info', subjectCode })
  } catch (e) {
    const code = (e as CbtError)?.code
    if (code === 'unknown_action' || isOutage(e)) return null
    throw e
  }
}

// ---------- mock ----------

export async function mockStart(subjectCode?: string): Promise<StartedSession> {
  if (!remote) {
    const start = Date.now()
    const picked = [...QUESTIONS].sort(() => Math.random() - 0.5).slice(0, MOCK_TEMPLATE.questionCount)
    return {
      sessionId: `local-${start}`,
      expiresAt: new Date(start + MOCK_TEMPLATE.durationSeconds * 1000).toISOString(),
      questions: picked.map((q) => ({ key: q.id, bankCode: q.id, stem: q.stem, options: q.options, pictures: q.pictures })),
      answers: {},
    }
  }
  const data = await invoke<{
    sessionId: string
    title?: string | null
    expiresAt: string
    questions: RemoteQuestion[]
    answers: Record<string, string>
  }>({ action: 'mock-start', subjectCode })

  const answers: Record<string, number> = {}
  for (const [sqId, label] of Object.entries(data.answers ?? {})) answers[sqId] = labelToIndex(label)

  return {
    sessionId: data.sessionId,
    title: data.title ?? undefined,
    expiresAt: data.expiresAt,
    questions: toExamQuestions(data.questions),
    answers,
  }
}

/**
 * The learner's running mock, if any. When the last one ran out of time while they were
 * away, the server marks it and `closedSessionId` names the result that is now ready.
 */
export async function restoreMock(): Promise<{ session: StartedSession | null; closedSessionId: string | null }> {
  if (!remote) return { session: null, closedSessionId: null }
  const data = await invoke<{
    session: {
      sessionId: string
      title?: string | null
      expiresAt: string
      questions: RemoteQuestion[]
      answers: Record<string, string>
    } | null
    closedSessionId?: string | null
  }>({ action: 'mock-restore' })
  if (!data.session) return { session: null, closedSessionId: data.closedSessionId ?? null }
  const answers: Record<string, number> = {}
  for (const [sqId, label] of Object.entries(data.session.answers ?? {})) {
    answers[sqId] = labelToIndex(label)
  }
  return {
    session: {
      sessionId: data.session.sessionId,
      title: data.session.title ?? undefined,
      expiresAt: data.session.expiresAt,
      questions: toExamQuestions(data.session.questions),
      answers,
    },
    closedSessionId: null,
  }
}

export async function mockRestore(): Promise<StartedSession | null> {
  return (await restoreMock()).session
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

/** Demo mode: the device's own list of wrong answers, oldest miss first. */
function localMistakes(subjectCode?: string): { q: Question; at: string; times: number; source: 'mock' | 'practice' }[] {
  const wanted = subjectCode?.toUpperCase()
  const subjectId = wanted ? SUBJECTS.find((x) => x.code === wanted)?.id ?? subjectCode?.toLowerCase() : null
  return Object.entries(loadLocalMistakes())
    .map(([code, m]) => ({ q: QUESTIONS.find((x) => x.id === code), ...m }))
    .filter((m): m is { q: Question; at: string; times: number; source: 'mock' | 'practice' } => Boolean(m.q))
    .filter((m) => !subjectId || m.q.subjectId === subjectId)
    .sort((a, b) => a.at.localeCompare(b.at))
}

/** Wrong answers not yet put right: how many, in which subjects, and the newest few. */
export async function getMistakes(): Promise<MistakeList> {
  if (!remote) {
    const all = localMistakes()
    const bySubject = new Map<string, { code: string; name: string; count: number }>()
    const items: MistakeItem[] = []
    for (const m of [...all].reverse()) {
      const subject = SUBJECTS.find((x) => x.id === m.q.subjectId)
      const code = subject?.code ?? 'MISC'
      const entry = bySubject.get(code) ?? { code, name: subject?.name ?? 'General', count: 0 }
      entry.count += 1
      bySubject.set(code, entry)
      if (items.length < 30) {
        items.push({
          bankCode: m.q.id,
          stem: m.q.stem,
          subjectCode: code,
          subjectName: entry.name,
          topic: TOPICS.find((t) => t.id === m.q.topicId)?.name ?? null,
          lastWrongAt: m.at,
          timesWrong: m.times,
          source: m.source,
        })
      }
    }
    return { total: all.length, subjects: [...bySubject.values()].sort((a, b) => b.count - a.count), items, remainingToday: -1 }
  }
  const data = await invoke<Partial<MistakeList>>({ action: 'mistakes' })
  return {
    total: data.total ?? 0,
    subjects: data.subjects ?? [],
    items: (data.items ?? []).map(withCleanPictures),
    remainingToday: data.remainingToday ?? -1,
  }
}

export async function practiceStart(opts: {
  subjectCode?: string
  topicCode?: string
  limit?: number
  /** Draw the set from the learner's own wrong answers instead of fresh questions. */
  mistakes?: boolean
  /** With `mistakes`: only the wrong answers of this mock. */
  sessionId?: string
} = {}): Promise<PracticeStartResult> {
  const { subjectCode, topicCode, limit = 10, mistakes = false, sessionId } = opts
  if (!remote && mistakes) {
    const all = localMistakes(subjectCode)
    return {
      questions: all.slice(0, limit).map(({ q }) => ({ key: q.id, bankCode: q.id, stem: q.stem, options: q.options, pictures: q.pictures })),
      setId: `local-${Date.now()}`,
      remainingToday: -1,
      mistakesLeft: all.length,
    }
  }
  if (!remote) {
    let pool = QUESTIONS
    if (topicCode) pool = pool.filter((q) => q.topicId === topicCode)
    else if (subjectCode) {
      // A subject's id is not always its lowercase code (Mathematics is `math` / `MTH`).
      const wanted = subjectCode.toUpperCase()
      const subjectId = SUBJECTS.find((x) => x.code === wanted)?.id ?? subjectCode.toLowerCase()
      pool = pool.filter((q) => q.subjectId === subjectId)
    }
    return {
      questions: [...pool]
        .sort(() => Math.random() - 0.5)
        .slice(0, limit)
        .map((q) => ({ key: q.id, bankCode: q.id, stem: q.stem, options: q.options, pictures: q.pictures })),
      setId: `local-${Date.now()}`,
      remainingToday: -1,
    }
  }
  const data = await invoke<{
    mode?: string
    questions: { bankCode: string | null; stem: string; options: string[]; pictures?: unknown }[]
    setId: string | null
    remainingToday: number
    mistakesLeft?: number
  }>({
    action: 'practice-start',
    subjectCode,
    topicCode,
    limit,
    ...(mistakes ? { mistakes: true, sessionId } : {}),
  })
  // A server from before the mistakes drill ignores the flag and sends fresh questions;
  // those must not be passed off as the learner's mistakes.
  if (mistakes && data.mode !== 'mistakes') {
    throw new CbtError('unavailable', 'This is not switched on yet. Please try again later.')
  }
  return {
    questions: toExamQuestions(data.questions ?? []),
    setId: data.setId ?? null,
    remainingToday: data.remainingToday ?? -1,
    mistakesLeft: data.mistakesLeft,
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
  return (await getTopicList(subjectCode, 'objective')).topics
}

export type QuestionKind = 'objective' | 'theory'

export interface TopicList {
  topics: { code: string; name: string; count: number }[]
  /** Live questions in the subject by kind; null when the server does not report them yet. */
  objectiveTotal: number | null
  theoryTotal: number | null
}

/** Topics of a subject with the number of live questions of one kind in each. */
export async function getTopicList(subjectCode: string, kind: QuestionKind): Promise<TopicList> {
  const data = await invoke<{
    topics: { code: string; name: string; count: number }[]
    objectiveTotal?: number
    theoryTotal?: number
  }>({ action: 'topics', subjectCode, kind })
  return {
    topics: data.topics ?? [],
    objectiveTotal: typeof data.objectiveTotal === 'number' ? data.objectiveTotal : null,
    theoryTotal: typeof data.theoryTotal === 'number' ? data.theoryTotal : null,
  }
}

// ---------- theory practice (self-marked) ----------

export interface TheoryQuestion {
  bankCode: string
  stem: string
  pictures?: QuestionPicture[]
  /** Shown for reference when the question came with options but no answer key. */
  options: string[]
  topic: string | null
  hasGuide: boolean
}

export interface TheoryReveal {
  attemptId: string | null
  /** Marking guide or model answer; null when none has been written yet. */
  guide: string | null
  /** Set when an answer key was added after the question was handed out. */
  answer: { label: string; content: string } | null
  remainingToday: number
}

export type TheoryRating = 'got_it' | 'partly' | 'missed'

export async function theoryStart(opts: {
  subjectCode: string
  topicCode?: string
  limit?: number
}): Promise<{ questions: TheoryQuestion[]; remainingToday: number }> {
  const data = await invoke<{ questions: TheoryQuestion[]; remainingToday: number }>({
    action: 'theory-start',
    subjectCode: opts.subjectCode,
    topicCode: opts.topicCode,
    limit: opts.limit ?? 5,
  })
  return { questions: (data.questions ?? []).map(withCleanPictures), remainingToday: data.remainingToday ?? -1 }
}

export async function theoryReveal(bankCode: string): Promise<TheoryReveal> {
  return invoke<TheoryReveal>({ action: 'theory-reveal', bankCode })
}

export async function theoryRate(attemptId: string, rating: TheoryRating): Promise<void> {
  await invoke<{ ok: boolean }>({ action: 'theory-rate', attemptId, rating })
}

export async function getResult(sessionId: string): Promise<ResultDetail> {
  const data = await invoke<ResultDetail>({ action: 'result-get', sessionId })
  return { ...data, questions: (data.questions ?? []).map(withCleanPictures) }
}

export async function getPracticeReview(setId: string | null): Promise<{ wrong: WrongQuestion[] }> {
  const data = await invoke<{ wrong: WrongQuestion[] }>({ action: 'practice-review', setId })
  return { ...data, wrong: (data.wrong ?? []).map(withCleanPictures) }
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

export type CheckoutStatus = 'success' | 'pending' | 'failed' | 'not_configured' | 'not_found'

/**
 * Ask the server to confirm a payment with Paystack now (on return from checkout) rather
 * than waiting for the webhook. Resolves `null` if the check itself could not run.
 */
export async function verifyCheckout(reference: string): Promise<CheckoutStatus | null> {
  try {
    const res = await invoke<{ status: 'success' | 'pending' | 'failed' }>({ action: 'checkout-verify', reference })
    return res.status
  } catch (e) {
    const code = (e as CbtError)?.code
    if (code === 'payments_not_configured') return 'not_configured'
    if (code === 'not_found' || code === 'bad_request') return 'not_found'
    return null
  }
}

// ---------- account ----------

/** Everything we hold about the signed-in learner, as one JSON-friendly object. */
export async function exportAccount(): Promise<Record<string, unknown>> {
  return invoke<Record<string, unknown>>({ action: 'account-export' })
}

/** Permanently delete the signed-in account. `confirm` must be the account's email. */
export async function deleteAccount(confirm: string): Promise<{ ok: boolean }> {
  return invoke<{ ok: boolean }>({ action: 'account-delete', confirm })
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
