// ============================================================
// AceMinds CBT engine — single Edge Function, action-routed.
//
// Actions:
//   mock-start      create (or resume) a timed mock session — server deadline
//   mock-restore    resume the active session with saved answers
//   answer          progressive autosave of one response
//   submit          server-side scoring, idempotent, builds results
//   practice-start  load a practice pool (answers stripped)
//   practice-check  check one practice answer (correctness + explanation)
//
// Rules enforced here (docs/01-aceminds-prd.md §5):
//   - deadlines are server-generated (expires_at)
//   - correct answers never leave the server during a protected session
//   - scoring is server-side and idempotent
//   - submitted sessions keep immutable question snapshots
// ============================================================
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders, error, json } from '../_shared/cors.ts'

const LABELS = ['A', 'B', 'C', 'D', 'E', 'F']

interface User {
  id: string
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
        return await practiceStart(svc, body)
      case 'practice-check':
        return await practiceCheck(svc, body)
      default:
        return error('unknown_action', `Unknown action: ${action}`)
    }
  } catch (e) {
    console.error('cbt error', e)
    return error('internal', e instanceof Error ? e.message : 'Internal error', 500)
  }
})

// ---------- helpers ----------

function stripOptions(raw: unknown): string[] {
  const opts = (raw ?? []) as { content: string }[]
  return opts.map((o) => o.content)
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

// ---------- actions ----------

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
      subject_id: null, // resolved below when possible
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

async function practiceStart(svc: SupabaseClient, body: Record<string, unknown>): Promise<Response> {
  const limit = Math.min(50, Math.max(1, Number(body.limit ?? 10)))

  let query = svc.from('questions').select('id, bank_code, stem, topic_id').eq('status', 'published')

  if (body.topicCode) {
    // topicCode is a stable code like 'eng-lec' — resolve to uuid first.
    const { data: topic } = await svc
      .from('topics')
      .select('id')
      .eq('code', String(body.topicCode))
      .maybeSingle()
    if (!topic) return json({ questions: [] })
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
    if (topicIds.length === 0) return json({ questions: [] })
    query = query.in('topic_id', topicIds)
  }

  const { data: rows, error: err } = await query.limit(1000)
  if (err) return error('query_failed', err.message, 500)
  if (!rows || rows.length === 0) return json({ questions: [] })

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
  return json({ questions })
}

async function practiceCheck(svc: SupabaseClient, body: Record<string, unknown>): Promise<Response> {
  const bankCode = String(body.bankCode ?? '')
  const choice = Number(body.choice)
  if (!bankCode || !Number.isInteger(choice) || choice < 0) {
    return error('bad_request', 'bankCode and integer choice are required')
  }

  const { data: q } = await svc
    .from('questions')
    .select('id, bank_code, stem, explanation, question_options(label, content, position, is_correct)')
    .eq('bank_code', bankCode)
    .eq('status', 'published')
    .maybeSingle()
  if (!q) return error('not_found', 'Question not found', 404)

  const options = [...(q.question_options ?? [])].sort((a, b) => a.position - b.position)
  const picked = options[choice]
  const correct = options.find((o) => o.is_correct)

  return json({
    bankCode: q.bank_code,
    isCorrect: Boolean(picked && correct && picked.label === correct.label),
    correctLabel: correct?.label ?? null,
    correctContent: correct?.content ?? null,
    explanation: (q.explanation as string | null) ?? 'No explanation recorded yet.',
  })
}
