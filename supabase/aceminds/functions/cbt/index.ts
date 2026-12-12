// ============================================================
// AceMinds CBT engine — single Edge Function, action-routed.
//
// Session actions:
//   mock-start      create (or resume) a timed mock session — server deadline
//   mock-restore    resume the active session with saved answers
//   answer          progressive autosave of one response
//   submit          server-side scoring, idempotent, builds results
//   practice-start  load a practice pool (answers stripped) — enforces daily limit
//   practice-check  check one practice answer (correctness + explanation) — logs it
//
// Account / analytics:
//   me              current plan, entitlements, daily limits, subscription
//   stats           streaks, totals, weekly activity, subject accuracy,
//                   weak topics (advanced gate), recent results
//   topics          topic list for a subject with published-question counts
//   result-get      full post-submission mock review (answers + explanations)
//   practice-review wrong answers from a practice set (answers + explanations)
//   report          student report on a broken question (Admin CMS queue)
//   checkout        initialise a Paystack transaction for a plan
//
// Rules enforced here (docs/01-aceminds-prd.md §5):
//   - deadlines are server-generated (expires_at)
//   - correct answers never leave the server during a protected session
//   - scoring is server-side and idempotent
//   - paid entitlements are resolved server-side only (never a frontend boolean)
//   - daily practice/mock allowances come from the active plan's entitlements
// ============================================================
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'

// Inlined from _shared/cors.ts: API-body deploys ship a single file, so
// relative imports fail to resolve at boot (BOOT_ERROR).
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function error(code: string, message: string, status = 400): Response {
  return json({ error: { code, message } }, status)
}

const LABELS = ['A', 'B', 'C', 'D', 'E', 'F']
const DAY_MS = 86_400_000
const LAGOS_OFFSET_MS = 3_600_000 // Africa/Lagos is UTC+1, no DST

interface User {
  id: string
  email?: string
}

interface StrippedQuestion {
  sqId?: string
  bankCode: string | null
  stem: string
  options: string[] // content only — never correctness
  position?: number
}

interface ActiveSessionPayload {
  sessionId: string
  templateId: string | null
  mode: string
  expiresAt: string
  startedAt: string
  questions: StrippedQuestion[]
  answers: Record<string, string> // sqId -> selected label
}

interface PlanInfo {
  code: string
  entitlements: Record<string, unknown>
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return error('unauthorized', 'Missing Authorization header', 401)

    const url = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!serviceKey) return error('server_misconfigured', 'SERVICE_ROLE_KEY not set', 500)

    const client: SupabaseClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const {
      data: { user },
    } = await client.auth.getUser()
    if (!user) return error('unauthorized', 'Invalid or expired token', 401)

    const svc = createClient(url, serviceKey, { auth: { persistSession: false } })
    const body = await req.json().catch(() => ({}))
    const action = String(body.action ?? '')

    switch (action) {
      case 'mock-start':
        return await mockStart(svc, user, body)
      case 'mock-restore':
        return await mockRestore(svc, user)
      case 'answer':
        return await answer(svc, user, body)
      case 'submit':
        return await submit(svc, user, body)
      case 'practice-start':
        return await practiceStart(svc, user, body)
      case 'practice-check':
        return await practiceCheck(svc, user, body)
      case 'me':
        return await me(svc, user)
      case 'stats':
        return await stats(svc, user)
      case 'topics':
        return await topics(svc, body)
      case 'result-get':
        return await resultGet(svc, user, body)
      case 'practice-review':
        return await practiceReview(svc, user, body)
      case 'report':
        return await report(svc, user, body)
      case 'checkout':
        return await checkout(svc, user, body)
      default:
        return error('unknown_action', `Unknown action: ${action}`)
    }
  } catch (e) {
    console.error('cbt error', e)
    return error('internal', e instanceof Error ? e.message : 'Internal error', 500)
  }
})

// ---------- helpers

function stripOptions(raw: unknown): string[] {
  const opts = (raw ?? []) as { content: string }[]
  return opts.map((o) => o.content)
}

/** Start of "today" for Nigerian users (UTC+1, no DST). */
function lagosDayStart(now = Date.now()): number {
  return Math.floor((now + LAGOS_OFFSET_MS) / DAY_MS) * DAY_MS - LAGOS_OFFSET_MS
}

const DEFAULT_FREE_ENTITLEMENTS: Record<string, unknown> = {
  practice_daily_limit: 20,
  mocks: 1,
}

async function getPlan(svc: SupabaseClient, userId: string): Promise<PlanInfo & { sub: Record<string, unknown> | null }> {
  const { data: sub } = await svc
    .from('subscriptions')
    .select('status, current_period_end, plan_id, plans(code, entitlements)')
    .eq('user_id', userId)
    .in('status', ['active', 'trialing'])
    .gt('current_period_end', new Date().toISOString())
    .order('current_period_end', { ascending: false })
    .limit(1)
    .maybeSingle()

  const embedded = sub?.plans as { code: string; entitlements: Record<string, unknown> } | null
  if (sub && embedded) {
    return { code: embedded.code, entitlements: embedded.entitlements ?? {}, sub }
  }

  const { data: free } = await svc.from('plans').select('entitlements').eq('code', 'free').maybeSingle()
  return {
    code: 'free',
    entitlements: (free?.entitlements as Record<string, unknown>) ?? DEFAULT_FREE_ENTITLEMENTS,
    sub: null,
  }
}

function asLimit(v: unknown, fallback: number): number {
  if (v === null) return -1 // -1 = unlimited
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

async function limitsFor(
  svc: SupabaseClient,
  userId: string,
  plan: PlanInfo,
): Promise<{ practiceRemainingToday: number; mocksRemainingToday: number; practiceUsedToday: number; mocksUsedToday: number }> {
  const dayStart = new Date(lagosDayStart()).toISOString()

  const practiceLimit = asLimit(plan.entitlements['practice_daily_limit'], 20)
  const mockLimit = asLimit(plan.entitlements['mocks'], 1)

  let practiceUsed = 0
  let mocksUsed = 0

  if (practiceLimit !== -1) {
    const { count } = await svc
      .from('practice_logs')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('answered_at', dayStart)
    practiceUsed = count ?? 0
  }
  if (mockLimit !== -1) {
    const { count } = await svc
      .from('exam_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('mode', 'mock')
      .gte('started_at', dayStart)
    mocksUsed = count ?? 0
  }

  return {
    practiceRemainingToday: practiceLimit === -1 ? -1 : Math.max(0, practiceLimit - practiceUsed),
    mocksRemainingToday: mockLimit === -1 ? -1 : Math.max(0, mockLimit - mocksUsed),
    practiceUsedToday: practiceUsed,
    mocksUsedToday: mocksUsed,
  }
}

async function loadActiveSession(
  svc: SupabaseClient,
  userId: string,
): Promise<{ session: Record<string, unknown>; expired: boolean } | null> {
  const { data: sessions } = await svc
    .from('exam_sessions')
    .select('id, template_id, mode, started_at, expires_at, status')
    .eq('user_id', userId)
    .eq('status', 'in_progress')
    .order('started_at', { ascending: false })
    .limit(1)
  const session = sessions?.[0]
  if (!session) return null
  const expired = new Date(session.expires_at as string).getTime() <= Date.now()
  return { session, expired }
}

async function hydrateSession(
  svc: SupabaseClient,
  session: Record<string, unknown>,
): Promise<ActiveSessionPayload> {
  const { data: sqs } = await svc
    .from('session_questions')
    .select('id, position, snapshot')
    .eq('session_id', session.id as string)
    .order('position', { ascending: true })

  const { data: resps } = await svc
    .from('responses')
    .select('session_question_id, selected_label')
    .in(
      'session_question_id',
      (sqs ?? []).map((s) => s.id),
    )

  const answers: Record<string, string> = {}
  for (const r of resps ?? []) {
    if (r.selected_label) answers[r.session_question_id as string] = r.selected_label
  }

  const questions: StrippedQuestion[] = (sqs ?? []).map((s) => {
    const snap = s.snapshot as {
      stem: string
      options: { label: string; content: string }[]
      bankCode?: string
    }
    return {
      sqId: s.id as string,
      bankCode: snap.bankCode ?? null,
      stem: snap.stem,
      options: snap.options.map((o) => o.content),
      position: s.position as number,
    }
  })

  return {
    sessionId: session.id as string,
    templateId: (session.template_id as string | null) ?? null,
    mode: session.mode as string,
    expiresAt: session.expires_at as string,
    startedAt: session.started_at as string,
    questions,
    answers,
  }
}

// ---------- session actions

async function mockStart(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  // Resume an existing live session instead of starting a second one.
  const active = await loadActiveSession(svc, user.id)
  if (active && !active.expired) {
    return json(await hydrateSession(svc, active.session))
  }
  if (active && active.expired) {
    // Close the expired session (auto-submit) before starting fresh.
    await scoreAndClose(svc, active.session, true)
  }

  // Plan allowance: mocks per day (free = 1). An expired session already
  // closed above still consumed today's allowance — that is intentional.
  const plan = await getPlan(svc, user.id)
  const limits = await limitsFor(svc, user.id, plan)
  if (limits.mocksRemainingToday === 0) {
    return error(
      'mock_limit',
      `Daily mock allowance reached (${plan.code} plan). Upgrade for more mock exams.`,
      402,
    )
  }

  // Template: body.templateId or the first active template.
  let template: Record<string, unknown> | null = null
  if (body.templateId) {
    const { data } = await svc
      .from('mock_templates')
      .select('id, duration_seconds, question_count, config')
      .eq('id', String(body.templateId))
      .eq('active', true)
      .maybeSingle()
    template = data
  } else {
    const { data } = await svc
      .from('mock_templates')
      .select('id, duration_seconds, question_count, config')
      .eq('active', true)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle()
    template = data
  }
  if (!template) return error('no_template', 'No active mock template found', 404)

  const duration = template.duration_seconds as number
  const count = template.question_count as number

  // Random pick: PostgREST can't ORDER BY random(), so sample in JS.
  const { data: allIds, error: pickErr } = await svc
    .from('questions')
    .select('id')
    .eq('status', 'published')
    .limit(1000)
  if (pickErr) return error('pick_failed', pickErr.message, 500)
  if (!allIds || allIds.length === 0) return error('no_questions', 'Question bank is empty', 404)

  const shuffledIds = allIds
    .map((r) => r.id as string)
    .sort(() => Math.random() - 0.5)
    .slice(0, count)

  const { data: picked, error: detailsErr } = await svc
    .from('questions')
    .select('id, bank_code, stem, question_options(label, content, position)')
    .in('id', shuffledIds)
  if (detailsErr) return error('pick_failed', detailsErr.message, 500)
  if (!picked || picked.length === 0) return error('no_questions', 'Question bank is empty', 404)

  const { data: session, error: sessErr } = await svc
    .from('exam_sessions')
    .insert({
      user_id: user.id,
      template_id: template.id as string,
      mode: 'mock',
      // SERVER-generated deadline — the client timer is display-only.
      expires_at: new Date(Date.now() + duration * 1000).toISOString(),
    })
    .select('id, started_at, expires_at, template_id, mode')
    .single()
  if (sessErr || !session) return error('session_create_failed', sessErr?.message ?? 'Unknown', 500)

  const rows = picked.map((q, i) => {
    const options = [...(q.question_options ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((o) => ({ label: o.label, content: o.content }))
    return {
      session_id: session.id,
      question_id: q.id,
      position: i + 1,
      snapshot: { stem: q.stem, options, bankCode: q.bank_code },
    }
  })
  const { error: sqErr } = await svc.from('session_questions').insert(rows)
  if (sqErr) return error('snapshot_failed', sqErr.message, 500)

  return json(await hydrateSession(svc, session))
}

async function mockRestore(svc: SupabaseClient, user: User): Promise<Response> {
  const active = await loadActiveSession(svc, user.id)
  if (!active || active.expired) return json({ session: null })
  return json({ session: await hydrateSession(svc, active.session) })
}

async function answer(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  const sessionId = String(body.sessionId ?? '')
  const sqId = String(body.questionId ?? '')
  const choice = Number(body.choice) // 0-based option index
  if (!sessionId || !sqId || !Number.isInteger(choice) || choice < 0) {
    return error('bad_request', 'sessionId, questionId and integer choice are required')
  }

  const { data: session } = await svc
    .from('exam_sessions')
    .select('id, user_id, status, expires_at')
    .eq('id', sessionId)
    .maybeSingle()
  if (!session || session.user_id !== user.id) return error('not_found', 'Session not found', 404)

  // Deadline check: past expiry → auto-submit instead of accepting the answer.
  if (new Date(session.expires_at as string).getTime() <= Date.now()) {
    if (session.status === 'in_progress') await scoreAndClose(svc, session, true)
    return json({ expired: true })
  }
  if (session.status !== 'in_progress') return error('closed', 'Session already submitted', 409)

  const { data: sq } = await svc
    .from('session_questions')
    .select('id, question_id, snapshot')
    .eq('id', sqId)
    .eq('session_id', sessionId)
    .maybeSingle()
  if (!sq) return error('not_found', 'Question not in session', 404)

  const snap = sq.snapshot as { options: { label: string }[] }
  const option = snap.options[choice]
  if (!option) return error('bad_choice', 'Choice out of range')

  const { data: optRow } = await svc
    .from('question_options')
    .select('id, is_correct')
    .eq('question_id', sq.question_id as string)
    .eq('label', option.label)
    .maybeSingle()

  const { error: upErr } = await svc.from('responses').upsert(
    {
      session_question_id: sq.id,
      selected_option_id: optRow?.id ?? null,
      selected_label: option.label,
      is_correct: optRow?.is_correct ?? false,
      answered_at: new Date().toISOString(),
    },
    { onConflict: 'session_question_id' },
  )
  if (upErr) return error('save_failed', upErr.message, 500)

  return json({ ok: true })
}

async function submit(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  const sessionId = String(body.sessionId ?? '')
  if (!sessionId) return error('bad_request', 'sessionId is required')

  const { data: session } = await svc
    .from('exam_sessions')
    .select('id, user_id, status, expires_at, started_at')
    .eq('id', sessionId)
    .maybeSingle()
  if (!session || session.user_id !== user.id) return error('not_found', 'Session not found', 404)

  // Idempotent: already closed → return the stored result.
  if (session.status !== 'in_progress') {
    return json(await storedResult(svc, session))
  }

  const expired = new Date(session.expires_at as string).getTime() <= Date.now()
  const payload = await scoreAndClose(svc, session, expired)
  return json(payload)
}

async function scoreAndClose(
  svc: SupabaseClient,
  session: Record<string, unknown>,
  auto: boolean,
): Promise<Record<string, unknown>> {
  const sessionId = session.id as string

  const { data: sqs } = await svc
    .from('session_questions')
    .select('id, question_id, snapshot, questions(topic_id, topics(subject_id, subjects(code)))')
    .eq('session_id', sessionId)
    .order('position', { ascending: true })

  const { data: resps } = await svc
    .from('responses')
    .select('session_question_id, is_correct')
    .in('session_question_id', (sqs ?? []).map((s) => s.id))

  const correctMap = new Map<string, boolean>()
  for (const r of resps ?? []) correctMap.set(r.session_question_id, r.is_correct === true)

  let score = 0
  const wrongBankCodes: string[] = []
  const breakdown = new Map<string, { correct: number; total: number }>()

  for (const sq of sqs ?? []) {
    const isCorrect = correctMap.get(sq.id as string) === true
    if (isCorrect) score += 1

    const snap = sq.snapshot as { bankCode?: string }
    if (!isCorrect && snap.bankCode) wrongBankCodes.push(snap.bankCode)

    const join = sq.questions as
      | { topic_id: string; topics: { subject_id: string; subjects: { code: string } } | null }
      | null
    const subjectCode = join?.topics?.subjects?.code ?? 'MISC'
    const entry = breakdown.get(subjectCode) ?? { correct: 0, total: 0 }
    entry.total += 1
    if (isCorrect) entry.correct += 1
    breakdown.set(subjectCode, entry)
  }

  const total = sqs?.length ?? 0
  const now = new Date().toISOString()

  await svc
    .from('exam_sessions')
    .update({
      status: auto ? 'auto_submitted' : 'submitted',
      submitted_at: now,
      score,
      total,
    })
    .eq('id', sessionId)
    .eq('status', 'in_progress')

  const { data: result } = await svc
    .from('exam_results')
    .upsert(
      {
        session_id: sessionId,
        user_id: session.user_id as string,
        total_score: score,
        max_score: total,
        duration_seconds: Math.max(
          0,
          Math.round(
            (Date.now() - new Date(session.started_at as string).getTime()) / 1000,
          ),
        ),
        submitted_at: now,
      },
      { onConflict: 'session_id' },
    )
    .select('id')
    .single()

  if (result) {
    await svc.from('result_breakdowns').delete().eq('result_id', result.id)
    const rows = [...breakdown.entries()].map(([subjectCode, v]) => ({
      result_id: result.id,
      subject_id: null as string | null,
      correct: v.correct,
      total: v.total,
      _subject_code: subjectCode,
    }))
    // Resolve subject ids for proper storage.
    const { data: subjects } = await svc.from('subjects').select('id, code')
    const codeToId = new Map((subjects ?? []).map((s) => [s.code, s.id]))
    await svc.from('result_breakdowns').insert(
      rows.map((r) => ({
        result_id: r.result_id,
        subject_id: codeToId.get(r._subject_code) ?? null,
        correct: r.correct,
        total: r.total,
      })),
    )
  }

  return {
    sessionId,
    score,
    total,
    percent: total ? Math.round((score / total) * 100) : 0,
    autoSubmitted: auto,
    wrongBankCodes,
    breakdown: [...breakdown.entries()].map(([subjectCode, v]) => ({
      subjectCode,
      ...v,
    })),
  }
}

async function storedResult(
  svc: SupabaseClient,
  session: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const { data: result } = await svc
    .from('exam_results')
    .select('total_score, max_score, submitted_at')
    .eq('session_id', session.id as string)
    .maybeSingle()

  const { data: sqs } = await svc
    .from('session_questions')
    .select('id, snapshot')
    .eq('session_id', session.id as string)
  const { data: resps } = await svc
    .from('responses')
    .select('session_question_id, is_correct, selected_label')
    .in('session_question_id', (sqs ?? []).map((s) => s.id))

  const correctSet = new Set((resps ?? []).filter((r) => r.is_correct).map((r) => r.session_question_id))
  const wrongBankCodes = (sqs ?? [])
    .filter((s) => !correctSet.has(s.id as string))
    .map((s) => (s.snapshot as { bankCode?: string }).bankCode)
    .filter((c): c is string => Boolean(c))

  return {
    sessionId: session.id,
    score: result?.total_score ?? session.score ?? 0,
    total: result?.max_score ?? session.total ?? 0,
    percent: result && result.max_score ? Math.round((result.total_score / result.max_score) * 100) : 0,
    autoSubmitted: session.status === 'auto_submitted',
    wrongBankCodes,
    breakdown: [],
    alreadySubmitted: true,
  }
}

// ---------- practice

async function practiceStart(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  let limit = Math.min(50, Math.max(1, Number(body.limit ?? 10)))

  // Plan allowance — clamp the set to what's left today; block at zero.
  const plan = await getPlan(svc, user.id)
  const limits = await limitsFor(svc, user.id, plan)
  if (limits.practiceRemainingToday === 0) {
    return error(
      'practice_limit',
      `Daily practice allowance reached (${plan.code} plan). Upgrade for unlimited practice.`,
      402,
    )
  }
  if (limits.practiceRemainingToday > 0) {
    limit = Math.min(limit, limits.practiceRemainingToday)
  }

  let query = svc.from('questions').select('id, bank_code, stem, topic_id').eq('status', 'published')

  if (body.topicCode) {
    // topicCode is a stable code like 'eng-lec' — resolve to uuid first.
    const { data: topic } = await svc
      .from('topics')
      .select('id')
      .eq('code', String(body.topicCode))
      .maybeSingle()
    if (!topic) return json({ questions: [], setId: null, remainingToday: limits.practiceRemainingToday })
    query = svc
      .from('questions')
      .select('id, bank_code, stem, topic_id')
      .eq('status', 'published')
      .eq('topic_id', topic.id as string)
  } else if (body.subjectCode) {
    const { data: topics } = await svc
      .from('topics')
      .select('id, subjects!inner(code)')
      .eq('subjects.code', String(body.subjectCode).toUpperCase())
    const topicIds = (topics ?? []).map((t) => t.id)
    if (topicIds.length === 0) {
      return json({ questions: [], setId: null, remainingToday: limits.practiceRemainingToday })
    }
    query = query.in('topic_id', topicIds)
  }

  const { data: rows, error: err } = await query.limit(1000)
  if (err) return error('query_failed', err.message, 500)
  if (!rows || rows.length === 0) {
    return json({ questions: [], setId: null, remainingToday: limits.practiceRemainingToday })
  }

  // Random sample in JS (PostgREST has no ORDER BY random()).
  const sample = rows.sort(() => Math.random() - 0.5).slice(0, limit)
  const { data: details, error: dErr } = await svc
    .from('questions')
    .select('id, bank_code, stem, question_options(label, content, position)')
    .in('id', sample.map((r) => r.id))
  if (dErr) return error('query_failed', dErr.message, 500)

  const data = details ?? []

  const questions: StrippedQuestion[] = (data ?? []).map((q) => ({
    bankCode: q.bank_code as string,
    stem: q.stem as string,
    options: stripOptions(
      [...(q.question_options ?? [])].sort((a, b) => a.position - b.position),
    ),
  }))
  return json({
    questions,
    setId: crypto.randomUUID(),
    remainingToday: limits.practiceRemainingToday,
  })
}

async function practiceCheck(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  const bankCode = String(body.bankCode ?? '')
  const choice = Number(body.choice)
  if (!bankCode || !Number.isInteger(choice) || choice < 0) {
    return error('bad_request', 'bankCode and integer choice are required')
  }

  const { data: q } = await svc
    .from('questions')
    .select(
      'id, bank_code, stem, explanation, topic_id, topics(subject_id), question_options(label, content, position, is_correct)',
    )
    .eq('bank_code', bankCode)
    .eq('status', 'published')
    .maybeSingle()
  if (!q) return error('not_found', 'Question not found', 404)

  const options = [...(q.question_options ?? [])].sort((a, b) => a.position - b.position)
  const picked = options[choice]
  const correct = options.find((o) => o.is_correct)
  const isCorrect = Boolean(picked && correct && picked.label === correct.label)

  // Durable attempt history (drives stats, streaks and daily limits).
  const join = q.topics as { subject_id: string | null } | null
  const setId = body.setId ? String(body.setId) : null
  await svc.from('practice_logs').insert({
    user_id: user.id,
    question_id: q.id,
    topic_id: (q.topic_id as string | null) ?? null,
    subject_id: join?.subject_id ?? null,
    is_correct: isCorrect,
    selected_label: picked?.label ?? null,
    set_id: setId,
  })

  return json({
    bankCode: q.bank_code,
    isCorrect,
    correctLabel: correct?.label ?? null,
    correctContent: correct?.content ?? null,
    explanation: (q.explanation as string | null) ?? 'No explanation recorded yet.',
  })
}

// ---------- account / analytics

async function me(svc: SupabaseClient, user: User): Promise<Response> {
  const plan = await getPlan(svc, user.id)
  const limits = await limitsFor(svc, user.id, plan)
  return json({
    plan: { code: plan.code, entitlements: plan.entitlements },
    limits: {
      practiceRemainingToday: limits.practiceRemainingToday,
      mocksRemainingToday: limits.mocksRemainingToday,
      practiceUsedToday: limits.practiceUsedToday,
      mocksUsedToday: limits.mocksUsedToday,
    },
    subscription: plan.sub
      ? {
          status: plan.sub.status,
          currentPeriodEnd: plan.sub.current_period_end,
        }
      : null,
  })
}

async function stats(svc: SupabaseClient, user: User): Promise<Response> {
  const plan = await getPlan(svc, user.id)
  const limits = await limitsFor(svc, user.id, plan)
  const advanced = plan.entitlements['analytics'] === 'advanced'
  const dayStartIso = new Date(lagosDayStart()).toISOString()

  // --- practice rows (all-time; capped for safety)
  const { data: logs } = await svc
    .from('practice_logs')
    .select('answered_at, is_correct, subject_id, topic_id, set_id, subjects(code, name), topics(code, name)')
    .eq('user_id', user.id)
    .order('answered_at', { ascending: false })
    .limit(20000)

  // --- mock sessions + results
  const { data: sessions } = await svc
    .from('exam_sessions')
    .select('id, mode, status, started_at, submitted_at, score, total')
    .eq('user_id', user.id)
    .eq('mode', 'mock')
    .order('started_at', { ascending: false })
    .limit(500)

  const { data: results } = await svc
    .from('exam_results')
    .select('session_id, total_score, max_score, submitted_at')
    .eq('user_id', user.id)
    .order('submitted_at', { ascending: false })
    .limit(500)

  const { data: breakdowns } = await svc
    .from('result_breakdowns')
    .select('correct, total, subject_id, exam_results!inner(user_id, session_id)')
    .eq('exam_results.user_id', user.id)

  const { data: subjects } = await svc.from('subjects').select('id, code, name')
  const subjectById = new Map((subjects ?? []).map((s) => [s.id, s]))

  // --- totals
  const answered = (logs ?? []).length
  const correct = (logs ?? []).filter((l) => l.is_correct).length
  const mockCount = (sessions ?? []).filter((s) => s.status !== 'in_progress').length

  // best mock percent
  const resultBySession = new Map((results ?? []).map((r) => [r.session_id, r]))
  let bestPercent = 0
  for (const s of sessions ?? []) {
    const r = resultBySession.get(s.id)
    const max = r?.max_score ?? s.total ?? 0
    const sc = r?.total_score ?? s.score ?? 0
    if (max > 0) bestPercent = Math.max(bestPercent, Math.round((sc / max) * 100))
  }

  // --- streak (Lagos days with any activity)
  const activeDays = new Set<string>()
  for (const l of logs ?? []) activeDays.add(l.answered_at.slice(0, 10))
  for (const s of sessions ?? []) activeDays.add(s.started_at.slice(0, 10))

  const fmtDay = (t: number) => new Date(t + LAGOS_OFFSET_MS).toISOString().slice(0, 10)
  let streakCurrent = 0
  const today = fmtDay(Date.now())
  let cursor = today
  // allow today to be empty without breaking yesterday's streak
  if (!activeDays.has(cursor)) cursor = fmtDay(Date.now() - DAY_MS)
  while (activeDays.has(cursor)) {
    streakCurrent += 1
    cursor = fmtDay(new Date(cursor + 'T00:00:00Z').getTime() - DAY_MS)
  }
  let streakLongest = 0
  const sortedDays = [...activeDays].sort()
  let run = 0
  let prev: number | null = null
  for (const d of sortedDays) {
    const t = new Date(d + 'T00:00:00Z').getTime()
    run = prev !== null && t - prev === DAY_MS ? run + 1 : 1
    streakLongest = Math.max(streakLongest, run)
    prev = t
  }

  // --- weekly activity (last 7 Lagos days): practice sets + mocks per day
  const week: { day: string; count: number }[] = []
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const setsByDay = new Map<string, Set<string>>()
  for (const l of logs ?? []) {
    if (!l.set_id) continue
    const d = l.answered_at.slice(0, 10)
    if (!setsByDay.has(d)) setsByDay.set(d, new Set())
    setsByDay.get(d)!.add(l.set_id)
  }
  const mocksByDay = new Map<string, number>()
  for (const s of sessions ?? []) {
    const d = s.started_at.slice(0, 10)
    mocksByDay.set(d, (mocksByDay.get(d) ?? 0) + 1)
  }
  for (let i = 6; i >= 0; i--) {
    const d = fmtDay(Date.now() - i * DAY_MS)
    const dow = new Date(d + 'T12:00:00Z').getUTCDay()
    week.push({
      day: dayNames[dow],
      count: (setsByDay.get(d)?.size ?? 0) + (mocksByDay.get(d) ?? 0),
    })
  }

  // --- subject accuracy: practice logs + mock breakdowns
  const subjAgg = new Map<string, { correct: number; total: number }>()
  const bump = (id: string | null, c: number, t: number) => {
    if (!id) return
    const e = subjAgg.get(id) ?? { correct: 0, total: 0 }
    e.correct += c
    e.total += t
    subjAgg.set(id, e)
  }
  for (const l of logs ?? []) bump(l.subject_id, l.is_correct ? 1 : 0, 1)
  for (const b of breakdowns ?? []) bump(b.subject_id, b.correct, b.total)

  const subjectStats = [...subjAgg.entries()]
    .map(([id, v]) => {
      const s = subjectById.get(id)
      return {
        code: s?.code ?? 'MISC',
        name: s?.name ?? 'General',
        correct: v.correct,
        total: v.total,
        accuracy: v.total ? Math.round((v.correct / v.total) * 100) : 0,
      }
    })
    .filter((s) => s.total > 0)
    .sort((a, b) => b.total - a.total)

  // --- weak topics (practice only; premium analytics gate)
  let weakTopics: { code: string; name: string; subject: string; correct: number; total: number; accuracy: number }[] | null = null
  if (advanced) {
    const topicAgg = new Map<string, { correct: number; total: number; name: string; subject: string }>()
    for (const l of logs ?? []) {
      const t = l.topics as { code: string; name: string } | null
      if (!t) continue
      const e = topicAgg.get(t.code) ?? { correct: 0, total: 0, name: t.name, subject: '' }
      e.correct += l.is_correct ? 1 : 0
      e.total += 1
      topicAgg.set(t.code, e)
    }
    weakTopics = [...topicAgg.entries()]
      .filter(([, v]) => v.total >= 3)
      .map(([code, v]) => ({
        code,
        name: v.name,
        subject: v.subject,
        correct: v.correct,
        total: v.total,
        accuracy: Math.round((v.correct / v.total) * 100),
      }))
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 8)
    // attach subject names
    const topicSubject = new Map((logs ?? []).map((l) => {
      const t = l.topics as { code: string } | null
      const s = l.subjects as { name: string } | null
      return [t?.code, s?.name ?? '']
    }))
    for (const w of weakTopics) w.subject = topicSubject.get(w.code) ?? ''
  }

  // --- recent mock results
  const recentResults = (sessions ?? [])
    .filter((s) => s.status !== 'in_progress')
    .slice(0, 8)
    .map((s) => {
      const r = resultBySession.get(s.id)
      const max = r?.max_score ?? s.total ?? 0
      const sc = r?.total_score ?? s.score ?? 0
      return {
        sessionId: s.id,
        score: sc,
        total: max,
        percent: max ? Math.round((sc / max) * 100) : 0,
        submittedAt: r?.submitted_at ?? s.submitted_at ?? s.started_at,
        auto: s.status === 'auto_submitted',
      }
    })

  // --- last practice set
  let lastPracticeSet: { setId: string; correct: number; total: number; at: string } | null = null
  const latestSet = (logs ?? []).find((l) => l.set_id)?.set_id as string | undefined
  if (latestSet) {
    const rows = (logs ?? []).filter((l) => l.set_id === latestSet)
    lastPracticeSet = {
      setId: latestSet,
      correct: rows.filter((r) => r.is_correct).length,
      total: rows.length,
      at: rows[0]?.answered_at ?? new Date().toISOString(),
    }
  }

  return json({
    plan: { code: plan.code, entitlements: plan.entitlements },
    limits: {
      practiceRemainingToday: limits.practiceRemainingToday,
      mocksRemainingToday: limits.mocksRemainingToday,
    },
    totals: {
      answered,
      correct,
      accuracy: answered ? Math.round((correct / answered) * 100) : 0,
      mockCount,
      bestPercent,
      setsCount: setsByDay.size ? [...setsByDay.values()].reduce((a, b) => a + b.size, 0) : 0,
      todayAnswered: (logs ?? []).filter((l) => l.answered_at >= dayStartIso).length,
    },
    streak: { current: streakCurrent, longest: streakLongest },
    week,
    subjects: subjectStats,
    weakTopics,
    recentResults,
    lastPracticeSet,
    advanced,
  })
}

async function topics(svc: SupabaseClient, body: Record<string, unknown>): Promise<Response> {
  const subjectCode = String(body.subjectCode ?? '').toUpperCase()
  if (!subjectCode) return error('bad_request', 'subjectCode is required')

  const { data: topicRows } = await svc
    .from('topics')
    .select('id, code, name, subject_id, subjects!inner(code)')
    .eq('subjects.code', subjectCode)
    .order('name', { ascending: true })
    .limit(500)

  const { data: qRows } = await svc
    .from('questions')
    .select('topic_id')
    .eq('status', 'published')
    .not('topic_id', 'is', null)
    .limit(20000)

  const counts = new Map<string, number>()
  for (const q of qRows ?? []) {
    const id = q.topic_id as string
    counts.set(id, (counts.get(id) ?? 0) + 1)
  }

  const list = (topicRows ?? [])
    .map((t) => ({
      code: t.code as string,
      name: t.name as string,
      count: counts.get(t.id as string) ?? 0,
    }))
    .filter((t) => t.count > 0)

  return json({ topics: list })
}

// ---------- review (post-submission answers are safe to reveal)

async function resultGet(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  const sessionId = String(body.sessionId ?? '')
  if (!sessionId) return error('bad_request', 'sessionId is required')

  const { data: session } = await svc
    .from('exam_sessions')
    .select('id, user_id, status, mode, started_at, submitted_at, score, total')
    .eq('id', sessionId)
    .maybeSingle()
  if (!session || session.user_id !== user.id) return error('not_found', 'Session not found', 404)
  if (session.status === 'in_progress') {
    return error('still_in_progress', 'Answers are hidden until the session is submitted', 409)
  }

  const { data: sqs } = await svc
    .from('session_questions')
    .select('id, position, question_id, snapshot')
    .eq('session_id', sessionId)
    .order('position', { ascending: true })

  const sqIds = (sqs ?? []).map((s) => s.id)
  const { data: resps } = await svc
    .from('responses')
    .select('session_question_id, selected_label, is_correct')
    .in('session_question_id', sqIds)
  const respBySq = new Map((resps ?? []).map((r) => [r.session_question_id, r]))

  const qids = [...new Set((sqs ?? []).map((s) => s.question_id as string))]
  const { data: qRows } = await svc
    .from('questions')
    .select('id, explanation, question_options(label, content, position, is_correct)')
    .in('id', qids)
  const qById = new Map((qRows ?? []).map((q) => [q.id, q]))

  const { data: result } = await svc
    .from('exam_results')
    .select('total_score, max_score, duration_seconds, submitted_at')
    .eq('session_id', sessionId)
    .maybeSingle()

  const questions = (sqs ?? []).map((s) => {
    const snap = s.snapshot as { stem: string; options: { label: string; content: string }[]; bankCode?: string }
    const resp = respBySq.get(s.id)
    const q = qById.get(s.question_id as string)
    const options = [...(q?.question_options ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((o) => ({ label: o.label, content: o.content, correct: o.is_correct === true }))
    const correctOpt = options.find((o) => o.correct)
    return {
      position: s.position,
      bankCode: snap.bankCode ?? null,
      stem: snap.stem,
      options,
      selectedLabel: resp?.selected_label ?? null,
      correctLabel: correctOpt?.label ?? null,
      isCorrect: resp?.is_correct === true,
      explanation: (q?.explanation as string | null) ?? '',
    }
  })

  return json({
    sessionId,
    score: result?.total_score ?? session.score ?? 0,
    total: result?.max_score ?? session.total ?? 0,
    durationSeconds: result?.duration_seconds ?? null,
    submittedAt: result?.submitted_at ?? session.submitted_at,
    auto: session.status === 'auto_submitted',
    questions,
  })
}

async function practiceReview(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  let query = svc
    .from('practice_logs')
    .select(
      'answered_at, is_correct, selected_label, set_id, question_id, questions(id, bank_code, stem, explanation, question_options(label, content, position, is_correct))',
    )
    .eq('user_id', user.id)
    .eq('is_correct', false)
    .order('answered_at', { ascending: false })
    .limit(500)

  const setId = body.setId ? String(body.setId) : null
  if (setId) query = query.eq('set_id', setId)

  const { data: rows } = await query
  const list = (rows ?? []).slice(0, setId ? 50 : 10)

  return json({
    setId,
    wrong: list.map((r) => {
      const q = r.questions as {
        bank_code: string
        stem: string
        explanation: string | null
        question_options: { label: string; content: string; position: number; is_correct: boolean }[]
      } | null
      const options = [...(q?.question_options ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((o) => ({ label: o.label, content: o.content, correct: o.is_correct === true }))
      const correctOpt = options.find((o) => o.correct)
      return {
        bankCode: q?.bank_code ?? null,
        stem: q?.stem ?? '',
        options,
        selectedLabel: r.selected_label,
        correctLabel: correctOpt?.label ?? null,
        explanation: q?.explanation ?? '',
        answeredAt: r.answered_at,
      }
    }),
  })
}

// ---------- reporting

async function report(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  const bankCode = String(body.bankCode ?? '')
  const reason = String(body.reason ?? 'other')
  const detail = String(body.detail ?? '').slice(0, 500)
  const allowed = ['wrong_answer', 'typo', 'unclear', 'duplicate', 'other']
  if (!bankCode || !allowed.includes(reason)) {
    return error('bad_request', 'bankCode and a valid reason are required')
  }

  const { data: q } = await svc.from('questions').select('id').eq('bank_code', bankCode).maybeSingle()
  if (!q) return error('not_found', 'Question not found', 404)

  const { error: insErr } = await svc.from('question_reports').insert({
    question_id: q.id,
    user_id: user.id,
    reason,
    detail,
  })
  if (insErr) {
    // partial unique index: one open report per user per question
    if (insErr.code === '23505') return json({ ok: true, duplicate: true })
    return error('report_failed', insErr.message, 500)
  }
  return json({ ok: true })
}

// ---------- billing (Paystack)

async function checkout(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  const planCode = String(body.planCode ?? '')
  if (!planCode || planCode === 'free') return error('bad_request', 'planCode is required')

  const secret = Deno.env.get('PAYSTACK_SECRET_KEY')
  if (!secret) {
    return error('payments_not_configured', 'Online payment is being activated — check back shortly.', 501)
  }

  const { data: plan } = await svc
    .from('plans')
    .select('id, code, name, price_kobo, currency')
    .eq('code', planCode)
    .eq('active', true)
    .maybeSingle()
  if (!plan) return error('plan_not_found', 'Plan not found', 404)
  if ((plan.price_kobo as number) <= 0) return error('bad_request', 'Free plan needs no checkout')

  const { data: profile } = await svc
    .from('profiles')
    .select('email')
    .eq('id', user.id)
    .maybeSingle()
  const email = user.email ?? profile?.email
  if (!email) return error('bad_request', 'Account has no email')

  const reference = 'am_' + crypto.randomUUID().replace(/-/g, '').slice(0, 20)
  const siteUrl = Deno.env.get('SITE_URL') ?? 'http://localhost:5173'

  const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email,
      amount: plan.price_kobo,
      currency: plan.currency ?? 'NGN',
      reference,
      callback_url: `${siteUrl}/upgrade?ref=${reference}`,
      metadata: { user_id: user.id, plan: plan.code },
    }),
  })
  const initJson = (await initRes.json().catch(() => ({}))) as {
    status?: boolean
    message?: string
    data?: { authorization_url?: string; reference?: string }
  }
  if (!initRes.ok || !initJson.status || !initJson.data?.authorization_url) {
    console.error('paystack init failed', initJson)
    return error('checkout_failed', initJson.message ?? 'Could not start checkout', 502)
  }

  const { error: txErr } = await svc.from('payment_transactions').insert({
    user_id: user.id,
    reference,
    amount_kobo: plan.price_kobo as number,
    currency: plan.currency ?? 'NGN',
    status: 'pending',
    plan_id: plan.id,
    provider: 'paystack',
  })
  if (txErr) return error('checkout_failed', txErr.message, 500)

  return json({
    authorizationUrl: initJson.data.authorization_url,
    reference,
    plan: plan.code,
    amountKobo: plan.price_kobo,
  })
}
