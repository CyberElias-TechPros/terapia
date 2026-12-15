// ============================================================
// AceMinds CBT engine — single Edge Function, action-routed.
//
// Session actions:
//   mock-start      create (or resume) a timed mock session — server deadline
//   mock-restore    resume the active session with saved answers
//   answer          progressive autosave of one response
//   submit          server-side scoring, idempotent, builds results
//   practice-start  load a practice pool (answers stripped) — enforces daily limit;
//                   with `mistakes: true`, a drill of the learner's own wrong answers
//   mistakes        wrong answers not yet put right: count, by subject, newest few
//   practice-check  check one practice answer (correctness + explanation) — logs it
//   theory-start    load self-marked theory questions (essay questions, and objective
//                   questions with no answer key on file) — no guides
//   theory-reveal   the marking guide for one theory question — counts toward the day
//   theory-rate     the learner's own mark for a revealed question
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
//   checkout-verify confirm a payment with Paystack on return from checkout
//   account-export  everything held about the signed-in learner, as JSON
//   account-delete  permanently delete the signed-in account (self-service)
//
// Pictures: every answer that lists questions (practice, theory, mock, mistakes and the two
// reviews) passes through withPictures(), which adds `pictures: [{ url, alt }]` to each
// question that has files in `question_assets` (migration 0011).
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
  /** Mock sections: which paper this question belongs to (absent on legacy sessions). */
  subjectCode?: string | null
  subjectName?: string | null
}

interface ActiveSessionPayload {
  sessionId: string
  templateId: string | null
  title: string | null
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

    // Answers that list questions get their pictures added on the way out.
    if (PICTURE_ACTIONS.has(action)) return await withPictures(svc, url, await route(svc, user, action, body))
    return await route(svc, user, action, body)
  } catch (e) {
    console.error('cbt error', e)
    // The detail is in the function log; a learner never sees database or stack text.
    return error('internal', 'Something went wrong on our side. Please try again.', 500)
  }
})

async function route(svc: SupabaseClient, user: User, action: string, body: Record<string, unknown>): Promise<Response> {
  switch (action) {
    case 'mock-start':
      return await mockStart(svc, user, body)
    case 'mock-restore':
      return await mockRestore(svc, user)
    case 'mock-info':
      return await mockInfo(svc, user, body)
    case 'answer':
      return await answer(svc, user, body)
    case 'submit':
      return await submit(svc, user, body)
    case 'practice-start':
      return await practiceStart(svc, user, body)
    case 'theory-start':
      return await theoryStart(svc, user, body)
    case 'theory-reveal':
      return await theoryReveal(svc, user, body)
    case 'theory-rate':
      return await theoryRate(svc, user, body)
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
    case 'mistakes':
      return await mistakes(svc, user)
    case 'practice-review':
      return await practiceReview(svc, user, body)
    case 'report':
      return await report(svc, user, body)
    case 'checkout':
      return await checkout(svc, user, body)
    case 'checkout-verify':
      return await checkoutVerify(svc, user, body)
    case 'account-export':
      return await accountExport(svc, user)
    case 'account-delete':
      return await accountDelete(svc, user, body)
    default:
      return error('unknown_action', `Unknown action: ${action}`)
  }
}

// ---------- pictures

interface Picture {
  url: string
  alt: string
}

const PICTURE_ACTIONS = new Set([
  'mock-start',
  'mock-restore',
  'practice-start',
  'theory-start',
  'result-get',
  'mistakes',
  'practice-review',
])
const PICTURE_BUCKET = 'question-pictures'
/** When question_pictures() was last found missing (migration 0011 not applied yet). */
let picturesMissingAt = 0

type WithCode = { bankCode?: unknown; pictures?: Picture[] }

/** Every list of questions in an answer body, whatever the action calls it. */
function questionLists(body: unknown): WithCode[][] {
  if (!body || typeof body !== 'object') return []
  const b = body as Record<string, unknown>
  const lists: WithCode[][] = []
  for (const key of ['questions', 'wrong', 'items']) {
    if (Array.isArray(b[key])) lists.push(b[key] as WithCode[])
  }
  const session = b.session as Record<string, unknown> | null | undefined
  if (session && Array.isArray(session.questions)) lists.push(session.questions as WithCode[])
  return lists
}

/**
 * Add `pictures` to the questions in a successful answer. A failure here never fails the
 * request: the learner gets the questions without pictures, and the cause is logged.
 */
async function withPictures(svc: SupabaseClient, baseUrl: string, res: Response): Promise<Response> {
  if (!res.ok) return res
  if (Date.now() - picturesMissingAt < 300_000) return res
  try {
    const body = await res.clone().json()
    const lists = questionLists(body)
    const codes = [
      ...new Set(
        lists.flatMap((list) => list.map((q) => q?.bankCode)).filter((c): c is string => typeof c === 'string' && c !== ''),
      ),
    ]
    if (codes.length === 0) return res

    const { data, error: rpcErr } = await svc.rpc('question_pictures', { p_codes: codes })
    if (rpcErr) {
      if (rpcMissing(rpcErr)) picturesMissingAt = Date.now()
      else console.error('question_pictures failed', rpcErr.message)
      return res
    }
    const rows = (data ?? []) as { bank_code: string; storage_path: string; alt_text: string | null }[]
    if (rows.length === 0) return res

    const root = `${baseUrl.replace(/\/+$/, '')}/storage/v1/object/public/${PICTURE_BUCKET}/`
    const byCode = new Map<string, Picture[]>()
    for (const r of rows) {
      const path = String(r.storage_path ?? '')
      // Paths only (the table also enforces this): never a link to another site.
      if (!path || /^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith('/') || path.includes('..')) continue
      const list = byCode.get(r.bank_code) ?? []
      list.push({ url: root + path.split('/').map(encodeURIComponent).join('/'), alt: (r.alt_text ?? '').trim() })
      byCode.set(r.bank_code, list)
    }
    if (byCode.size === 0) return res
    for (const list of lists) {
      for (const q of list) {
        const pics = typeof q?.bankCode === 'string' ? byCode.get(q.bankCode) : undefined
        if (pics) q.pictures = pics
      }
    }
    return json(body, res.status)
  } catch (e) {
    console.error('withPictures failed', e)
    return res
  }
}

// ---------- helpers

type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>

/**
 * PostgREST returns at most 1,000 rows per request, whatever `.limit()` asks for. Read a
 * whole result set page by page. The query must have a stable order.
 */
async function fetchAll<T>(page: (from: number, to: number) => Page<T>, max = 20000): Promise<T[]> {
  const size = 1000
  const out: T[] = []
  for (let from = 0; from < max; from += size) {
    const { data, error: err } = await page(from, from + size - 1)
    if (err) throw new Error(err.message)
    const rows = data ?? []
    out.push(...rows)
    if (rows.length < size) break
  }
  return out
}

/**
 * Run an `in (...)` lookup in batches. A full mock has 180 questions, and 180 UUIDs in one
 * request overflow the URL limit — the query then fails and every answer would read as blank.
 */
async function fetchByIds<T>(ids: string[], run: (batch: string[]) => Page<T>, size = 50): Promise<T[]> {
  const out: T[] = []
  for (let i = 0; i < ids.length; i += size) {
    const { data, error: err } = await run(ids.slice(i, i + size))
    if (err) throw new Error(err.message)
    out.push(...(data ?? []))
  }
  return out
}

/** An answer sent just before time ran out may land just after it. */
const ANSWER_GRACE_MS = 20_000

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
  theory_daily_limit: 10,
}

/** Free-plan fallback when a plan row predates the theory entitlement (migration 0007). */
const DEFAULT_THEORY_LIMIT = 10

async function getPlan(svc: SupabaseClient, userId: string): Promise<PlanInfo & { sub: Record<string, unknown> | null }> {
  const { data: subs } = await svc
    .from('subscriptions')
    .select('status, current_period_end, plan_id, plans(code, entitlements, price_kobo)')
    .eq('user_id', userId)
    .in('status', ['active', 'trialing'])
    .gt('current_period_end', new Date().toISOString())
    .order('current_period_end', { ascending: false })
    .limit(20)

  // A learner can hold two running plans (e.g. Premium with days left, then a Basic top-up).
  // The better plan applies for as long as it runs; the later end date only breaks ties.
  type Embedded = { code: string; entitlements: Record<string, unknown>; price_kobo: number | null }
  const ranked = (subs ?? [])
    .map((sub) => ({ sub, plan: sub.plans as unknown as Embedded | null }))
    .filter((x): x is { sub: (typeof x)['sub']; plan: Embedded } => Boolean(x.plan))
    .sort((a, b) => (b.plan.price_kobo ?? 0) - (a.plan.price_kobo ?? 0))
  const best = ranked[0]
  if (best) {
    return { code: best.plan.code, entitlements: best.plan.entitlements ?? {}, sub: best.sub }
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

/**
 * Questions this learner has practised today (Lagos day). The daily allowance counts each
 * question once: going back over a miss does not use it up twice.
 */
async function practisedToday(svc: SupabaseClient, userId: string): Promise<Set<string>> {
  const dayStart = new Date(lagosDayStart()).toISOString()
  const rows = await fetchAll<{ question_id: string | null }>(
    (from, to) =>
      svc
        .from('practice_logs')
        .select('question_id')
        .eq('user_id', userId)
        .gte('answered_at', dayStart)
        .order('answered_at', { ascending: true })
        .range(from, to),
    5000,
  )
  return new Set(rows.map((r) => r.question_id).filter((id): id is string => Boolean(id)))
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
    practiceUsed = (await practisedToday(svc, userId)).size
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
    .select('id, user_id, template_id, mode, subject_id, started_at, expires_at, status')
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

  const resps = await fetchByIds<{ session_question_id: string; selected_label: string | null }>(
    (sqs ?? []).map((s) => s.id as string),
    (batch) => svc.from('responses').select('session_question_id, selected_label').in('session_question_id', batch),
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
      subjectCode?: string
      subjectName?: string
    }
    return {
      sqId: s.id as string,
      bankCode: snap.bankCode ?? null,
      stem: snap.stem,
      options: snap.options.map((o) => o.content),
      position: s.position as number,
      subjectCode: snap.subjectCode ?? null,
      subjectName: snap.subjectName ?? null,
    }
  })

  let title: string | null = null
  if (session.template_id) {
    const { data: tpl } = await svc
      .from('mock_templates')
      .select('title')
      .eq('id', session.template_id as string)
      .maybeSingle()
    title = (tpl?.title as string | undefined) ?? null
  }
  // A one-subject paper (WAEC, NECO, university tests) is named after its subject.
  if (title && session.subject_id) {
    const { data: subj } = await svc.from('subjects').select('name').eq('id', session.subject_id as string).maybeSingle()
    if (subj?.name) title = `${title} — ${subj.name as string}`
  }

  return {
    sessionId: session.id as string,
    templateId: (session.template_id as string | null) ?? null,
    title,
    mode: session.mode as string,
    expiresAt: session.expires_at as string,
    startedAt: session.started_at as string,
    questions,
    answers,
  }
}

// ---------- mock blueprint (which template + which papers this learner sits)
//
// A template describes one exam's mock. Its papers come from, in order:
//   1. explicit `mock_sections` rows            — fixed papers (e.g. a screening test)
//   2. config.mode = 'profile_subjects'         — the learner's own subjects, with
//        config.per_subject        {"ENG": 60}    questions for specific subject codes
//        config.per_subject_default 40            questions for every other subject
//        config.first              ["ENG"]        subject codes that open the exam
//        config.max_subjects       4              cap on papers
//   3. config.mode = 'single_subject'           — ONE of the learner's subjects per sitting,
//        chosen by the learner (SSCE papers are sat one subject at a time)
//        config.per_subject / per_subject_default   questions, as above
//        config.minutes {"MTH": 90} / minutes_default 60   length of that paper
//   4. neither                                  — legacy: random published questions
//
// config.seconds_per_question (profile_subjects) sets the clock from the number of
// questions planned for THIS learner, so two subjects do not get a five-subject clock.
// Mock exams use objective questions only; theory questions have their own practice mode.

/** App exam id (profiles.exam_type) → database codes. Keep in sync with web `lib/store.ts`. */
const EXAM_CODES: Record<string, { board: string; exam: string }> = {
  utme: { board: 'JAMB', exam: 'UTME' },
  ssce: { board: 'WAEC', exam: 'SSCE' },
  'neco-ssce': { board: 'NECO', exam: 'SSCE' },
  postutme: { board: 'UNI', exam: 'PUTME' },
  university: { board: 'UNI', exam: 'UGRAD' },
}

interface MockSection {
  subjectId: string
  code: string
  name: string
  want: number
}

interface MockBlueprint {
  templateId: string
  title: string
  durationSeconds: number
  /** Planned size: sum of section sizes, or the template's question_count for legacy templates. */
  questionCount: number
  /** null = legacy template without papers. */
  sections: MockSection[] | null
  mode: 'fixed' | 'profile_subjects' | 'single_subject' | 'legacy'
  /** single_subject: the papers the learner can choose between. */
  choices?: MockSection[]
}

interface PickedQuestion {
  id: string
  bankCode: string | null
  stem: string
  options: { label: string; content: string }[]
  subjectCode: string | null
  subjectName: string | null
}

function shuffled<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function positiveInt(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : fallback
}

async function resolveMockBlueprint(
  svc: SupabaseClient,
  userId: string,
  templateId: string | null,
  subjectCode: string | null = null,
): Promise<{ blueprint: MockBlueprint } | { fail: Response }> {
  const { data: profile } = await svc
    .from('profiles')
    .select('exam_type, subjects')
    .eq('id', userId)
    .maybeSingle()
  const examType = String(profile?.exam_type ?? '')
  const wanted = EXAM_CODES[examType]

  let query = svc
    .from('mock_templates')
    .select('id, title, duration_seconds, question_count, config, exam_types(code, exam_boards(code))')
    .eq('active', true)
    .order('created_at', { ascending: true })
  if (templateId) query = query.eq('id', templateId)
  const { data: templates, error: tplErr } = await query
  if (tplErr) return { fail: error('template_lookup_failed', tplErr.message, 500) }

  type TemplateRow = {
    id: string
    title: string
    duration_seconds: number
    question_count: number
    config: Record<string, unknown> | null
    exam_types: { code: string; exam_boards: { code: string } | null } | null
  }
  const rows = (templates ?? []) as unknown as TemplateRow[]
  const matches = (t: TemplateRow) =>
    Boolean(wanted) && t.exam_types?.code === wanted.exam && t.exam_types?.exam_boards?.code === wanted.board

  // An explicit templateId wins; otherwise the learner's exam decides. Accounts that have
  // not picked an exam yet fall back to the oldest active template.
  const template = templateId ? rows[0] : (rows.find(matches) ?? (wanted ? undefined : rows[0]))
  if (!template) {
    return {
      fail: error(
        'no_template',
        wanted
          ? 'Mock exams for your exam are not ready yet. Practice by topic in the meantime.'
          : 'No active mock template found',
        404,
      ),
    }
  }

  const base = {
    templateId: template.id,
    title: template.title,
    durationSeconds: template.duration_seconds,
  }
  const config = template.config ?? {}

  // 1. Fixed papers.
  const { data: fixed } = await svc
    .from('mock_sections')
    .select('subject_id, question_count, subjects(code, name)')
    .eq('template_id', template.id)
  const fixedRows = (fixed ?? []) as unknown as {
    subject_id: string
    question_count: number
    subjects: { code: string; name: string } | null
  }[]
  if (fixedRows.length > 0) {
    const sections = fixedRows
      .filter((r) => r.subjects && r.question_count > 0)
      .map((r) => ({ subjectId: r.subject_id, code: r.subjects!.code, name: r.subjects!.name, want: r.question_count }))
    return {
      blueprint: { ...base, mode: 'fixed', sections, questionCount: sections.reduce((n, x) => n + x.want, 0) },
    }
  }

  // 2. The learner's own subjects — all in one sitting, or one paper at a time.
  if (config['mode'] === 'profile_subjects' || config['mode'] === 'single_subject') {
    const ids = ((profile?.subjects as string[] | null) ?? []).filter(Boolean)
    if (ids.length === 0) {
      return {
        fail: error('no_subjects', 'Choose your exam subjects in Settings before starting a mock.', 409),
      }
    }
    const { data: subjectRows } = await svc.from('subjects').select('id, code, name').in('id', ids)
    const perSubject = (config['per_subject'] as Record<string, unknown> | undefined) ?? {}
    const fallback = positiveInt(config['per_subject_default'], 40)
    const first = ((config['first'] as string[] | undefined) ?? []).map((c) => String(c).toUpperCase())
    const rank = (code: string) => {
      const i = first.indexOf(code.toUpperCase())
      return i === -1 ? first.length : i
    }
    const single = config['mode'] === 'single_subject'
    const sections = ((subjectRows ?? []) as { id: string; code: string; name: string }[])
      .sort((a, b) => rank(a.code) - rank(b.code) || a.name.localeCompare(b.name))
      .slice(0, single ? 50 : positiveInt(config['max_subjects'], 9))
      .map((r) => ({
        subjectId: r.id,
        code: r.code,
        name: r.name,
        want: positiveInt(perSubject[r.code] ?? perSubject[r.code.toUpperCase()], fallback),
      }))
    if (sections.length === 0) {
      return {
        fail: error('no_subjects', 'Choose your exam subjects in Settings before starting a mock.', 409),
      }
    }

    if (single) {
      // One paper per sitting. Without a choice the blueprint describes the first paper,
      // and `choices` lists them all so the app can ask.
      const wanted = subjectCode ? subjectCode.toUpperCase() : null
      const chosen = wanted ? sections.find((x) => x.code.toUpperCase() === wanted) : sections[0]
      if (!chosen) {
        return {
          fail: error('bad_subject', 'That subject is not one of your exam subjects. Add it in Settings first.', 409),
        }
      }
      const minutes = (config['minutes'] as Record<string, unknown> | undefined) ?? {}
      const paperMinutes = positiveInt(
        minutes[chosen.code] ?? minutes[chosen.code.toUpperCase()],
        positiveInt(config['minutes_default'], Math.round(template.duration_seconds / 60)),
      )
      return {
        blueprint: {
          ...base,
          mode: 'single_subject',
          title: `${template.title} — ${chosen.name}`,
          durationSeconds: paperMinutes * 60,
          sections: [chosen],
          questionCount: chosen.want,
          choices: sections,
        },
      }
    }

    const questionCount = sections.reduce((n, x) => n + x.want, 0)
    const pace = Number(config['seconds_per_question'])
    return {
      blueprint: {
        ...base,
        mode: 'profile_subjects',
        durationSeconds: Number.isFinite(pace) && pace > 0 ? Math.round(questionCount * pace) : base.durationSeconds,
        sections,
        questionCount,
      },
    }
  }

  // 4. Legacy template.
  return { blueprint: { ...base, mode: 'legacy', sections: null, questionCount: template.question_count } }
}

// `questions.type` says how a question is served (migration 0007 keeps it true):
//   objective — everything except 'theory': 2+ options and an answer key → practice, mocks
//   theory    — essay questions and questions with no key on file → theory practice
type Serving = 'objective' | 'theory'

async function publishedIdsForSubject(
  svc: SupabaseClient,
  subjectId: string,
  serving: Serving = 'objective',
): Promise<string[]> {
  const rows = await fetchAll<{ id: string }>((from, to) => {
    let q = svc
      .from('questions')
      .select('id, topics!inner(subject_id)')
      .eq('status', 'published')
      .eq('topics.subject_id', subjectId)
    q = serving === 'theory' ? q.eq('type', 'theory') : q.neq('type', 'theory')
    return q.order('id', { ascending: true }).range(from, to)
  })
  return rows.map((r) => r.id)
}

/** Every published question id of one kind, whatever its subject. */
async function publishedIds(svc: SupabaseClient, topicId?: string, serving: Serving = 'objective'): Promise<string[]> {
  const rows = await fetchAll<{ id: string }>((from, to) => {
    let q = svc.from('questions').select('id').eq('status', 'published')
    q = serving === 'theory' ? q.eq('type', 'theory') : q.neq('type', 'theory')
    if (topicId) q = q.eq('topic_id', topicId)
    return q.order('id', { ascending: true }).range(from, to)
  })
  return rows.map((r) => r.id)
}

/** True when PostgREST says the function is not in the database (migration not applied yet). */
function rpcMissing(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false
  return err.code === 'PGRST202' || err.code === '42883' || /could not find the function/i.test(err.message ?? '')
}

/**
 * Up to `limit` random live question ids of one kind, in random order.
 *
 * The database does the sampling (`pick_question_ids`, migration 0008), so a subject with
 * thousands of questions costs one small query. On a database without that function the
 * ids are read page by page and sampled here — slower, same result.
 */
async function pickIds(
  svc: SupabaseClient,
  opts: { subjectId?: string; topicId?: string; serving?: Serving; limit: number; exclude?: Iterable<string> },
): Promise<string[]> {
  const serving = opts.serving ?? 'objective'
  const exclude = opts.exclude ? [...opts.exclude] : []
  if (opts.limit <= 0) return []
  const { data, error: rpcErr } = await svc.rpc('pick_question_ids', {
    p_subject: opts.subjectId ?? null,
    p_topic: opts.topicId ?? null,
    p_theory: serving === 'theory',
    p_limit: opts.limit,
    p_exclude: exclude,
  })
  if (!rpcErr && Array.isArray(data)) return (data as { id: string }[]).map((r) => r.id)
  if (rpcErr && !rpcMissing(rpcErr)) throw new Error(rpcErr.message)

  const all = opts.topicId
    ? await publishedIds(svc, opts.topicId, serving)
    : opts.subjectId
      ? await publishedIdsForSubject(svc, opts.subjectId, serving)
      : await publishedIds(svc, undefined, serving)
  const skip = new Set(exclude)
  return shuffled(skip.size ? all.filter((id) => !skip.has(id)) : all).slice(0, opts.limit)
}

async function pickMockQuestions(
  svc: SupabaseClient,
  blueprint: MockBlueprint,
): Promise<{ questions: PickedQuestion[] } | { fail: Response }> {
  // Ordered list of (question id → paper). Papers stay together, in blueprint order.
  const plan: { id: string; subjectCode: string | null; subjectName: string | null }[] = []
  try {
    if (blueprint.sections) {
      for (const section of blueprint.sections) {
        const ids = await pickIds(svc, { subjectId: section.subjectId, limit: section.want })
        for (const id of ids) plan.push({ id, subjectCode: section.code, subjectName: section.name })
      }
    } else {
      for (const id of await pickIds(svc, { limit: blueprint.questionCount })) {
        plan.push({ id, subjectCode: null, subjectName: null })
      }
    }
  } catch (e) {
    console.error('pick failed', e)
    return { fail: error('pick_failed', 'Could not pick questions', 500) }
  }
  if (plan.length === 0) {
    return {
      fail: error(
        'no_questions',
        'There are no published questions for your subjects yet — please check back soon.',
        404,
      ),
    }
  }

  // Load details in batches: one `in (...)` with 180 UUIDs overflows the request URL limit.
  const details = new Map<string, { bank_code: string | null; stem: string; options: { label: string; content: string }[] }>()
  for (let i = 0; i < plan.length; i += 50) {
    const batch = plan.slice(i, i + 50).map((p) => p.id)
    const { data, error: detailsErr } = await svc
      .from('questions')
      .select('id, bank_code, stem, question_options(label, content, position)')
      .in('id', batch)
    if (detailsErr) return { fail: error('pick_failed', detailsErr.message, 500) }
    for (const q of data ?? []) {
      const options = [...((q.question_options ?? []) as { label: string; content: string; position: number }[])]
        .sort((a, b) => a.position - b.position)
        .map((o) => ({ label: o.label, content: o.content }))
      details.set(q.id as string, { bank_code: (q.bank_code as string | null) ?? null, stem: q.stem as string, options })
    }
  }

  const questions: PickedQuestion[] = []
  for (const p of plan) {
    const d = details.get(p.id)
    if (!d || d.options.length < 2) continue // unusable question — never show it in an exam
    questions.push({
      id: p.id,
      bankCode: d.bank_code,
      stem: d.stem,
      options: d.options,
      subjectCode: p.subjectCode,
      subjectName: p.subjectName,
    })
  }
  if (questions.length === 0) return { fail: error('no_questions', 'Question bank is empty', 404) }
  return { questions }
}

/** What the next mock will look like for this learner — shown before they press Start. */
async function mockInfo(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  const resolved = await resolveMockBlueprint(
    svc,
    user.id,
    body.templateId ? String(body.templateId) : null,
    body.subjectCode ? String(body.subjectCode) : null,
  )
  if ('fail' in resolved) return resolved.fail
  const { blueprint } = resolved

  const objectiveCount = async (subjectId: string): Promise<number> => {
    const { count } = await svc
      .from('questions')
      .select('id, topics!inner(subject_id)', { count: 'exact', head: true })
      .eq('status', 'published')
      .neq('type', 'theory')
      .eq('topics.subject_id', subjectId)
    return count ?? 0
  }

  let sections: { code: string; name: string; questions: number; available: number }[] = []
  let total = blueprint.questionCount
  if (blueprint.sections) {
    sections = await Promise.all(
      blueprint.sections.map(async (section) => {
        const available = await objectiveCount(section.subjectId)
        return { code: section.code, name: section.name, questions: Math.min(section.want, available), available }
      }),
    )
    total = sections.reduce((n, x) => n + x.questions, 0)
  } else {
    const { count } = await svc
      .from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'published')
      .neq('type', 'theory')
    total = Math.min(blueprint.questionCount, count ?? 0)
  }

  // single_subject: every paper the learner can sit, so the app can offer the choice.
  const choices = blueprint.choices
    ? await Promise.all(
        blueprint.choices.map(async (c) => {
          const available = await objectiveCount(c.subjectId)
          return { code: c.code, name: c.name, questions: Math.min(c.want, available), available }
        }),
      )
    : []

  const durationSeconds =
    total >= blueprint.questionCount || total === 0
      ? blueprint.durationSeconds
      : Math.max(300, Math.round((blueprint.durationSeconds * total) / blueprint.questionCount))

  const plan = await getPlan(svc, user.id)
  const limits = await limitsFor(svc, user.id, plan)
  return json({
    title: blueprint.title,
    mode: blueprint.mode,
    plannedQuestions: blueprint.questionCount,
    questionCount: total,
    durationSeconds,
    sections,
    choices,
    selectedSubject: blueprint.mode === 'single_subject' ? (blueprint.sections?.[0]?.code ?? null) : null,
    mocksRemainingToday: limits.mocksRemainingToday,
  })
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

  const resolved = await resolveMockBlueprint(
    svc,
    user.id,
    body.templateId ? String(body.templateId) : null,
    body.subjectCode ? String(body.subjectCode) : null,
  )
  if ('fail' in resolved) return resolved.fail
  const blueprint = resolved.blueprint
  if (blueprint.mode === 'single_subject' && !body.subjectCode && (blueprint.choices?.length ?? 0) > 1) {
    return error('subject_required', 'Choose which subject to sit for this paper.', 400)
  }

  const picks = await pickMockQuestions(svc, blueprint)
  if ('fail' in picks) return picks.fail
  const picked = picks.questions

  // A thin bank must not hand out a 2-hour clock for a handful of questions: keep the
  // template's seconds-per-question pace when fewer questions than planned are available.
  const duration =
    picked.length >= blueprint.questionCount
      ? blueprint.durationSeconds
      : Math.max(300, Math.round((blueprint.durationSeconds * picked.length) / blueprint.questionCount))
  const template = { id: blueprint.templateId }

  const { data: session, error: sessErr } = await svc
    .from('exam_sessions')
    .insert({
      user_id: user.id,
      template_id: template.id as string,
      mode: 'mock',
      ...(blueprint.mode === 'single_subject' && blueprint.sections?.[0]
        ? { subject_id: blueprint.sections[0].subjectId }
        : {}),
      // SERVER-generated deadline — the client timer is display-only.
      expires_at: new Date(Date.now() + duration * 1000).toISOString(),
    })
    .select('id, started_at, expires_at, template_id, mode, subject_id')
    .single()
  if (sessErr && (sessErr as { code?: string }).code === '23505') {
    // The database allows one running mock per learner (migration 0007). A second request
    // racing this one — a double tap, or another device — resumes the mock that won.
    const winner = await loadActiveSession(svc, user.id)
    if (winner && !winner.expired) return json(await hydrateSession(svc, winner.session))
  }
  if (sessErr || !session) return error('session_create_failed', sessErr?.message ?? 'Unknown', 500)

  const rows = picked.map((q, i) => ({
    session_id: session.id,
    question_id: q.id,
    position: i + 1,
    snapshot: {
      stem: q.stem,
      options: q.options,
      bankCode: q.bankCode,
      ...(q.subjectCode ? { subjectCode: q.subjectCode, subjectName: q.subjectName } : {}),
    },
  }))
  const { error: sqErr } = await svc.from('session_questions').insert(rows)
  if (sqErr) {
    // Don't leave an empty in-progress session behind: it would block the next start and
    // burn the learner's daily mock allowance for an exam they never saw.
    await svc.from('exam_sessions').delete().eq('id', session.id)
    return error('snapshot_failed', sqErr.message, 500)
  }

  return json(await hydrateSession(svc, session))
}

async function mockRestore(svc: SupabaseClient, user: User): Promise<Response> {
  const active = await loadActiveSession(svc, user.id)
  if (!active) return json({ session: null })
  if (active.expired) {
    // Time ran out while the learner was away: mark it now so the result is waiting for them
    // instead of staying "in progress" until they happen to start another mock.
    await scoreAndClose(svc, active.session, true)
    return json({ session: null, closedSessionId: active.session.id })
  }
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
    .select('id, user_id, status, expires_at, started_at')
    .eq('id', sessionId)
    .maybeSingle()
  if (!session || session.user_id !== user.id) return error('not_found', 'Session not found', 404)

  // Deadline check: past expiry → auto-submit instead of accepting the answer.
  if (session.status !== 'in_progress') return error('closed', 'Session already submitted', 409)
  if (new Date(session.expires_at as string).getTime() + ANSWER_GRACE_MS <= Date.now()) {
    await scoreAndClose(svc, session, true)
    return json({ expired: true })
  }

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

  // Every read and write here is checked. A silent failure would mark a paper 0, or leave it
  // open for ever; throwing lets the caller retry (closing a session is idempotent).
  const { data: sqs, error: sqErr } = await svc
    .from('session_questions')
    .select('id, question_id, snapshot, questions(topic_id, topics(subject_id, subjects(code)))')
    .eq('session_id', sessionId)
    .order('position', { ascending: true })
  if (sqErr) throw new Error(sqErr.message)

  const resps = await fetchByIds<{ session_question_id: string; is_correct: boolean | null }>(
    (sqs ?? []).map((s) => s.id as string),
    (batch) => svc.from('responses').select('session_question_id, is_correct').in('session_question_id', batch),
  )

  const correctMap = new Map<string, boolean>()
  for (const r of resps) correctMap.set(r.session_question_id, r.is_correct === true)

  let score = 0
  const wrongBankCodes: string[] = []
  const breakdown = new Map<string, { correct: number; total: number }>()

  for (const sq of sqs ?? []) {
    const isCorrect = correctMap.get(sq.id as string) === true
    if (isCorrect) score += 1

    const snap = sq.snapshot as { bankCode?: string; subjectCode?: string }
    if (!isCorrect && snap.bankCode) wrongBankCodes.push(snap.bankCode)

    const join = sq.questions as unknown as
      | { topic_id: string; topics: { subject_id: string; subjects: { code: string } } | null }
      | null
    // The paper the question was served in comes first; the bank's subject is the fallback.
    const subjectCode = snap.subjectCode ?? join?.topics?.subjects?.code ?? 'MISC'
    const entry = breakdown.get(subjectCode) ?? { correct: 0, total: 0 }
    entry.total += 1
    if (isCorrect) entry.correct += 1
    breakdown.set(subjectCode, entry)
  }

  const total = sqs?.length ?? 0
  const now = new Date().toISOString()

  const { error: closeErr } = await svc
    .from('exam_sessions')
    .update({
      status: auto ? 'auto_submitted' : 'submitted',
      submitted_at: now,
      score,
      total,
    })
    .eq('id', sessionId)
    .eq('status', 'in_progress')
  if (closeErr) throw new Error(closeErr.message)

  const startedAt = new Date(session.started_at as string).getTime()
  const { data: result, error: resultErr } = await svc
    .from('exam_results')
    .upsert(
      {
        session_id: sessionId,
        user_id: session.user_id as string,
        total_score: score,
        max_score: total,
        duration_seconds: Number.isFinite(startedAt) ? Math.max(0, Math.round((Date.now() - startedAt) / 1000)) : null,
        submitted_at: now,
      },
      { onConflict: 'session_id' },
    )
    .select('id')
    .single()
  if (resultErr) throw new Error(resultErr.message)

  if (result) {
    // The per-paper table is a convenience copy; the result above is already safe, so a
    // failure here is logged rather than turned into a failed submit.
    const { data: subjects } = await svc.from('subjects').select('id, code')
    const codeToId = new Map((subjects ?? []).map((s) => [s.code, s.id]))
    const { error: delErr } = await svc.from('result_breakdowns').delete().eq('result_id', result.id)
    const { error: insErr } = delErr
      ? { error: delErr }
      : await svc.from('result_breakdowns').insert(
          [...breakdown.entries()].map(([subjectCode, v]) => ({
            result_id: result.id,
            subject_id: codeToId.get(subjectCode) ?? null,
            correct: v.correct,
            total: v.total,
          })),
        )
    if (insErr) console.error('breakdown save failed', sessionId, insErr.message)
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
    .select('id, total_score, max_score, submitted_at')
    .eq('session_id', session.id as string)
    .maybeSingle()

  const { data: sqs } = await svc
    .from('session_questions')
    .select('id, snapshot')
    .eq('session_id', session.id as string)
  const resps = await fetchByIds<{ session_question_id: string; is_correct: boolean | null }>(
    (sqs ?? []).map((s) => s.id as string),
    (batch) => svc.from('responses').select('session_question_id, is_correct').in('session_question_id', batch),
  )

  const correctSet = new Set(resps.filter((r) => r.is_correct).map((r) => r.session_question_id))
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
    breakdown: result ? (await storedBreakdown(svc, result.id as string)).map(({ subjectCode, correct, total }) => ({ subjectCode, correct, total })) : [],
    alreadySubmitted: true,
  }
}

/** Per-subject score saved with a result, with subject names, largest paper first. */
async function storedBreakdown(
  svc: SupabaseClient,
  resultId: string,
): Promise<{ subjectCode: string; subjectName: string; correct: number; total: number }[]> {
  const { data } = await svc
    .from('result_breakdowns')
    .select('correct, total, subjects(code, name)')
    .eq('result_id', resultId)
  return ((data ?? []) as unknown as { correct: number; total: number; subjects: { code: string; name: string } | null }[])
    .map((r) => ({
      subjectCode: r.subjects?.code ?? 'MISC',
      subjectName: r.subjects?.name ?? 'General',
      correct: r.correct,
      total: r.total,
    }))
    .filter((r) => r.total > 0)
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

  const empty = () => json({ questions: [], setId: null, remainingToday: limits.practiceRemainingToday })

  // A drill of the learner's own wrong answers instead of fresh questions.
  if (body.mistakes === true) return await mistakesStart(svc, user, body, limit, limits.practiceRemainingToday)

  // Which part of the bank: one topic, one subject, or everything.
  const scope: { subjectId?: string; topicId?: string } = {}
  if (body.topicCode) {
    // topicCode is a stable code like 'eng-lec' — resolve to uuid first.
    let topicQuery = svc.from('topics').select('id, subjects!inner(code)').eq('code', String(body.topicCode))
    if (body.subjectCode) topicQuery = topicQuery.eq('subjects.code', String(body.subjectCode).toUpperCase())
    const { data: topicRows } = await topicQuery.limit(1)
    const topic = topicRows?.[0]
    if (!topic) return empty()
    scope.topicId = topic.id as string
  } else if (body.subjectCode) {
    const { data: subject } = await svc
      .from('subjects')
      .select('id')
      .eq('code', String(body.subjectCode).toUpperCase())
      .maybeSingle()
    if (!subject) return empty()
    scope.subjectId = subject.id as string
  }

  // On a limited plan, questions already practised today are free to repeat, so offer
  // fresh ones first and keep the allowance for those.
  let sampleIds: string[]
  try {
    const seen = limits.practiceRemainingToday >= 0 ? await practisedToday(svc, user.id) : new Set<string>()
    // Questions of an exam the learner has open are never handed out for practice: their
    // answers stay hidden until the exam is submitted.
    const inExam = await openMockQuestionIds(svc, user.id)
    sampleIds = await pickIds(svc, { ...scope, limit, exclude: new Set([...seen, ...inExam]) })
    if (sampleIds.length === 0 && seen.size > 0) sampleIds = await pickIds(svc, { ...scope, limit, exclude: inExam })
  } catch (e) {
    console.error('practice pick failed', e)
    return error('query_failed', 'Could not load questions', 500)
  }
  if (sampleIds.length === 0) return empty()

  let details: { id: string; bank_code: string | null; stem: string; question_options: { label: string; content: string; position: number }[] | null }[]
  try {
    details = await fetchByIds(sampleIds, (batch) =>
      svc.from('questions').select('id, bank_code, stem, question_options(label, content, position)').in('id', batch),
    )
  } catch (e) {
    console.error('practice details failed', e)
    return error('query_failed', 'Could not load questions', 500)
  }
  // Keep the shuffled order (the lookup returns rows in table order).
  const order = new Map(sampleIds.map((id, i) => [id, i]))
  details.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))

  const data = details ?? []

  const questions: StrippedQuestion[] = (data ?? [])
    .map((q) => ({
      bankCode: q.bank_code as string,
      stem: q.stem as string,
      options: stripOptions(
        [...(q.question_options ?? [])].sort((a, b) => a.position - b.position),
      ),
    }))
    // A question that cannot be answered or checked must never reach a learner.
    .filter((q) => q.bankCode && q.options.length >= 2)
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
  if (await inOpenMock(svc, user.id, q.id as string)) return error('in_open_mock', OPEN_MOCK_MESSAGE, 409)

  const options = [...(q.question_options ?? [])].sort((a, b) => a.position - b.position)
  const picked = options[choice]
  if (!picked) return error('bad_choice', 'Choice out of range')
  // A question can carry more than one accepted answer; any of them is right. The answer
  // shown back is the learner's own when it is right, otherwise the first accepted one.
  const accepted = options.filter((o) => o.is_correct)
  if (accepted.length === 0) {
    return error('not_markable', 'This question has no answer key yet. It has moved to theory practice.', 409)
  }
  const isCorrect = picked.is_correct === true
  const correct = isCorrect ? picked : accepted[0]

  // The daily allowance is enforced here too, not only when a set is handed out. A question
  // already practised today can always be tried again.
  const plan = await getPlan(svc, user.id)
  const practiceLimit = asLimit(plan.entitlements['practice_daily_limit'], 20)
  if (practiceLimit !== -1) {
    const seen = await practisedToday(svc, user.id)
    if (!seen.has(q.id as string) && seen.size >= practiceLimit) {
      return error(
        'practice_limit',
        `Daily practice allowance reached (${plan.code} plan). Upgrade for unlimited practice.`,
        402,
      )
    }
  }

  // Durable attempt history (drives stats, streaks and daily limits).
  const join = q.topics as unknown as { subject_id: string | null } | null
  const setId = body.setId ? String(body.setId) : null
  const log = {
    user_id: user.id,
    question_id: q.id,
    topic_id: (q.topic_id as string | null) ?? null,
    subject_id: join?.subject_id ?? null,
    is_correct: isCorrect,
    selected_label: picked.label,
    set_id: setId,
  }
  let { error: logErr } = await svc.from('practice_logs').insert(log)
  if (logErr) ({ error: logErr } = await svc.from('practice_logs').insert(log))
  // The learner still gets their answer; the missing history row is in the function log.
  if (logErr) console.error('practice log failed', user.id, q.id, logErr.message)

  return json({
    bankCode: q.bank_code,
    isCorrect,
    correctLabel: correct?.label ?? null,
    correctContent: correct?.content ?? null,
    explanation: (q.explanation as string | null) ?? 'No explanation recorded yet.',
  })
}

// ---------- theory practice (self-marked)
//
// A theory question has no machine-checkable answer: an essay question, or an objective
// question whose key is not on file. The learner answers on paper or in their head, asks
// for the marking guide, and marks themselves. Nothing here feeds scores or accuracy.

interface TheoryQuestion {
  bankCode: string
  stem: string
  /** Present (2+) only for objective questions waiting for an answer key. */
  options: string[]
  topic: string | null
  subjectCode: string | null
  hasGuide: boolean
}

/** Distinct theory questions opened today (Lagos day) and the plan's daily allowance. */
async function theoryAllowance(
  svc: SupabaseClient,
  userId: string,
  plan: PlanInfo,
): Promise<{ limit: number; used: number; remaining: number; seenToday: Set<string> }> {
  const limit = asLimit(plan.entitlements['theory_daily_limit'], plan.code === 'free' ? DEFAULT_THEORY_LIMIT : -1)
  const seenToday = new Set<string>()
  if (limit !== -1) {
    const dayStart = new Date(lagosDayStart()).toISOString()
    // The table arrives with migration 0007; before that there is simply no history.
    const { data } = await svc
      .from('theory_attempts')
      .select('question_id')
      .eq('user_id', userId)
      .gte('revealed_at', dayStart)
      .limit(2000)
    for (const r of data ?? []) if (r.question_id) seenToday.add(r.question_id as string)
  }
  return {
    limit,
    used: seenToday.size,
    remaining: limit === -1 ? -1 : Math.max(0, limit - seenToday.size),
    seenToday,
  }
}

async function theoryTotals(
  svc: SupabaseClient,
  userId: string,
): Promise<{ revealed: number; gotIt: number; partly: number; missed: number }> {
  const count = async (rating?: string): Promise<number> => {
    let q = svc.from('theory_attempts').select('id', { count: 'exact', head: true }).eq('user_id', userId)
    if (rating) q = q.eq('rating', rating)
    const { count: n } = await q
    return n ?? 0
  }
  const [revealed, gotIt, partly, missed] = await Promise.all([count(), count('got_it'), count('partly'), count('missed')])
  return { revealed, gotIt, partly, missed }
}

async function theoryStart(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  let limit = Math.min(20, Math.max(1, Number(body.limit ?? 5) || 5))

  const plan = await getPlan(svc, user.id)
  const allowance = await theoryAllowance(svc, user.id, plan)
  if (allowance.remaining === 0) {
    return error(
      'theory_limit',
      `Daily theory allowance reached (${plan.code} plan). Upgrade for unlimited theory practice.`,
      402,
    )
  }
  if (allowance.remaining > 0) limit = Math.min(limit, allowance.remaining)

  const empty = () => json({ questions: [], remainingToday: allowance.remaining })

  const scope: { subjectId?: string; topicId?: string } = {}
  if (body.topicCode) {
    let topicQuery = svc.from('topics').select('id, subjects!inner(code)').eq('code', String(body.topicCode))
    if (body.subjectCode) topicQuery = topicQuery.eq('subjects.code', String(body.subjectCode).toUpperCase())
    const { data: topicRows } = await topicQuery.limit(1)
    const topic = topicRows?.[0]
    if (!topic) return empty()
    scope.topicId = topic.id as string
  } else if (body.subjectCode) {
    const { data: subject } = await svc
      .from('subjects')
      .select('id')
      .eq('code', String(body.subjectCode).toUpperCase())
      .maybeSingle()
    if (!subject) return empty()
    scope.subjectId = subject.id as string
  } else {
    return error('bad_request', 'subjectCode is required')
  }

  // Questions this learner has never opened come first. A few more than needed are
  // looked at so that questions with a marking guide can go to the front.
  const want = Math.min(60, limit * 4)
  let candidates: string[]
  try {
    const { data: history } = await svc
      .from('theory_attempts')
      .select('question_id')
      .eq('user_id', user.id)
      .order('revealed_at', { ascending: false })
      .limit(5000)
    const done = new Set((history ?? []).map((r) => r.question_id as string))
    candidates = await pickIds(svc, { ...scope, serving: 'theory', limit: want, exclude: done })
    if (candidates.length === 0 && done.size > 0) {
      candidates = await pickIds(svc, { ...scope, serving: 'theory', limit: want })
    }
  } catch (e) {
    console.error('theory pick failed', e)
    return error('query_failed', 'Could not load questions', 500)
  }
  if (candidates.length === 0) return empty()

  type Row = {
    id: string
    bank_code: string | null
    stem: string
    explanation: string | null
    topics: { name: string; subjects: { code: string } | null } | null
    question_options: { label: string; content: string; position: number }[] | null
  }
  let details: Row[]
  try {
    details = await fetchByIds<Row>(candidates, (batch) =>
      svc
        .from('questions')
        .select('id, bank_code, stem, explanation, topics(name, subjects(code)), question_options(label, content, position)')
        .in('id', batch) as unknown as Page<Row>,
    )
  } catch (e) {
    console.error('theory details failed', e)
    return error('query_failed', 'Could not load questions', 500)
  }
  const order = new Map(candidates.map((id, i) => [id, i]))
  const hasGuide = (r: Row) => Boolean(r.explanation && r.explanation.trim())
  details.sort(
    (a, b) => Number(hasGuide(b)) - Number(hasGuide(a)) || (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
  )

  const questions: TheoryQuestion[] = details
    .filter((r) => r.bank_code && r.stem && r.stem.trim())
    .slice(0, limit)
    .map((r) => {
      const options = [...(r.question_options ?? [])].sort((a, b) => a.position - b.position).map((o) => o.content)
      return {
        bankCode: r.bank_code as string,
        stem: r.stem,
        // One lone "option" on an essay question is its answer, not a choice: keep it back.
        options: options.length >= 2 ? options : [],
        topic: r.topics?.name ?? null,
        subjectCode: r.topics?.subjects?.code ?? null,
        hasGuide: hasGuide(r),
      }
    })

  return json({ questions, remainingToday: allowance.remaining })
}

/**
 * The questions of the mock exam(s) the learner has open right now. Practice and theory
 * both show answers, and a mock paper names its questions by the same bank code — without
 * this the answer to any question of an open exam was one request away.
 */
async function openMockQuestionIds(svc: SupabaseClient, userId: string): Promise<Set<string>> {
  const { data: open, error: openErr } = await svc
    .from('exam_sessions')
    .select('id')
    .eq('user_id', userId)
    .eq('mode', 'mock')
    .eq('status', 'in_progress')
  if (openErr) throw new Error(openErr.message)
  const ids = (open ?? []).map((r) => r.id as string)
  if (ids.length === 0) return new Set()
  const rows = await fetchAll<{ question_id: string }>((from, to) =>
    svc.from('session_questions').select('question_id').in('session_id', ids).order('id').range(from, to),
  )
  return new Set(rows.map((r) => r.question_id))
}

async function inOpenMock(svc: SupabaseClient, userId: string, questionId: string): Promise<boolean> {
  const { data: open, error: openErr } = await svc
    .from('exam_sessions')
    .select('id')
    .eq('user_id', userId)
    .eq('mode', 'mock')
    .eq('status', 'in_progress')
  if (openErr) throw new Error(openErr.message)
  const ids = (open ?? []).map((r) => r.id as string)
  if (ids.length === 0) return false
  const { count, error: sqErr } = await svc
    .from('session_questions')
    .select('id', { count: 'exact', head: true })
    .in('session_id', ids)
    .eq('question_id', questionId)
  if (sqErr) throw new Error(sqErr.message)
  return (count ?? 0) > 0
}

const OPEN_MOCK_MESSAGE = 'This question is in your open mock exam. Submit the exam to see its answer.'

async function theoryReveal(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  const bankCode = String(body.bankCode ?? '')
  if (!bankCode) return error('bad_request', 'bankCode is required')

  const { data: q } = await svc
    .from('questions')
    .select('id, bank_code, type, explanation, topic_id, topics(subject_id), question_options(label, content, position, is_correct)')
    .eq('bank_code', bankCode)
    .eq('status', 'published')
    .maybeSingle()
  if (!q) return error('not_found', 'Question not found', 404)
  if (await inOpenMock(svc, user.id, q.id as string)) return error('in_open_mock', OPEN_MOCK_MESSAGE, 409)

  const plan = await getPlan(svc, user.id)
  const allowance = await theoryAllowance(svc, user.id, plan)
  // A question already opened today can always be opened again.
  if (allowance.limit !== -1 && !allowance.seenToday.has(q.id as string) && allowance.remaining === 0) {
    return error(
      'theory_limit',
      `Daily theory allowance reached (${plan.code} plan). Upgrade for unlimited theory practice.`,
      402,
    )
  }

  const options = [...((q.question_options ?? []) as { label: string; content: string; position: number; is_correct: boolean }[])]
    .sort((a, b) => a.position - b.position)
  // If an admin has set the key since this question was handed out, show it.
  const accepted = options.filter((o) => o.is_correct)
  const explanation = ((q.explanation as string | null) ?? '').trim()
  const guide =
    explanation ||
    (options.length === 1 ? options[0].content.trim() : '') ||
    null

  const join = q.topics as unknown as { subject_id: string | null } | null
  // Opening the same question again on the same day is the same attempt: it is counted
  // once on the progress page, and a later mark replaces the earlier one.
  const { data: earlier } = await svc
    .from('theory_attempts')
    .select('id')
    .eq('user_id', user.id)
    .eq('question_id', q.id)
    .gte('revealed_at', new Date(lagosDayStart()).toISOString())
    .order('revealed_at', { ascending: false })
    .limit(1)
  let attempt: { id: string } | null = (earlier?.[0] as { id: string } | undefined) ?? null
  if (!attempt) {
    const { data: created, error: logErr } = await svc
      .from('theory_attempts')
      .insert({
        user_id: user.id,
        question_id: q.id,
        topic_id: (q.topic_id as string | null) ?? null,
        subject_id: join?.subject_id ?? null,
      })
      .select('id')
      .single()
    if (logErr) console.error('theory attempt log failed', user.id, q.id, logErr.message)
    attempt = (created as { id: string } | null) ?? null
  }

  const remaining =
    allowance.limit === -1
      ? -1
      : Math.max(0, allowance.limit - (allowance.used + (allowance.seenToday.has(q.id as string) ? 0 : 1)))

  return json({
    bankCode: q.bank_code,
    attemptId: (attempt?.id as string | undefined) ?? null,
    guide,
    answer: options.length >= 2 && accepted.length > 0 ? { label: accepted[0].label, content: accepted[0].content } : null,
    remainingToday: remaining,
  })
}

async function theoryRate(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  const attemptId = String(body.attemptId ?? '')
  const rating = String(body.rating ?? '')
  if (!attemptId || !['got_it', 'partly', 'missed'].includes(rating)) {
    return error('bad_request', 'attemptId and a rating of got_it, partly or missed are required')
  }
  const { data, error: upErr } = await svc
    .from('theory_attempts')
    .update({ rating, rated_at: new Date().toISOString() })
    .eq('id', attemptId)
    .eq('user_id', user.id)
    .select('id')
  if (upErr) return error('rate_failed', upErr.message, 500)
  if (!data || data.length === 0) return error('not_found', 'Attempt not found', 404)
  return json({ ok: true })
}

// ---------- account / analytics

async function me(svc: SupabaseClient, user: User): Promise<Response> {
  const plan = await getPlan(svc, user.id)
  const limits = await limitsFor(svc, user.id, plan)
  const theory = await theoryAllowance(svc, user.id, plan)
  return json({
    plan: { code: plan.code, entitlements: plan.entitlements },
    limits: {
      practiceRemainingToday: limits.practiceRemainingToday,
      mocksRemainingToday: limits.mocksRemainingToday,
      practiceUsedToday: limits.practiceUsedToday,
      mocksUsedToday: limits.mocksUsedToday,
      theoryRemainingToday: theory.remaining,
      theoryUsedToday: theory.used,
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
  const dayStartMs = lagosDayStart()

  // --- practice rows (newest first; read page by page, capped for safety)
  type LogRow = { id: string; answered_at: string; is_correct: boolean; subject_id: string | null; topic_id: string | null; set_id: string | null }
  const logs = await fetchAll<LogRow>((from, to) =>
    svc
      .from('practice_logs')
      .select('id, answered_at, is_correct, subject_id, topic_id, set_id')
      .eq('user_id', user.id)
      .order('answered_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, to),
  )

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
  // Days are Nigerian days throughout: a session at 00:30 in Lagos is still 23:30 UTC of the
  // day before, and counting it there would break a streak the learner has in fact kept.
  const fmtDay = (t: number) => new Date(t + LAGOS_OFFSET_MS).toISOString().slice(0, 10)
  const dayOf = (iso: string) => fmtDay(new Date(iso).getTime())
  const activeDays = new Set<string>()
  for (const l of logs ?? []) activeDays.add(dayOf(l.answered_at))
  for (const s of sessions ?? []) activeDays.add(dayOf(s.started_at))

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
    const d = dayOf(l.answered_at)
    if (!setsByDay.has(d)) setsByDay.set(d, new Set())
    setsByDay.get(d)!.add(l.set_id)
  }
  const mocksByDay = new Map<string, number>()
  for (const s of sessions ?? []) {
    const d = dayOf(s.started_at)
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
  let weakTopics: { code: string; name: string; subject: string; subjectCode: string | null; correct: number; total: number; accuracy: number }[] | null = null
  if (advanced) {
    const topicRows = await fetchAll<{ id: string; code: string; name: string; subject_id: string | null }>((from, to) =>
      svc.from('topics').select('id, code, name, subject_id').order('id', { ascending: true }).range(from, to),
    )
    const topicById = new Map(topicRows.map((t) => [t.id, t]))
    const topicAgg = new Map<string, { correct: number; total: number; name: string; subject: string; subjectCode: string | null }>()
    for (const l of logs) {
      const t = l.topic_id ? topicById.get(l.topic_id) : null
      if (!t) continue
      const e = topicAgg.get(t.code) ?? {
        correct: 0,
        total: 0,
        name: t.name,
        subject: (t.subject_id ? subjectById.get(t.subject_id)?.name : '') ?? '',
        subjectCode: (t.subject_id ? subjectById.get(t.subject_id)?.code : null) ?? null,
      }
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
        subjectCode: v.subjectCode,
        correct: v.correct,
        total: v.total,
        accuracy: Math.round((v.correct / v.total) * 100),
      }))
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 8)
  }

  // --- recent mock results, each with its per-paper scores (for a score out of 400)
  const papersBySession = new Map<string, { subjectCode: string; correct: number; total: number }[]>()
  for (const b of breakdowns ?? []) {
    const link = b.exam_results as unknown as { session_id: string } | { session_id: string }[] | null
    const sid = Array.isArray(link) ? link[0]?.session_id : link?.session_id
    if (!sid || b.total <= 0) continue
    const list = papersBySession.get(sid) ?? []
    list.push({ subjectCode: subjectById.get(b.subject_id)?.code ?? 'MISC', correct: b.correct, total: b.total })
    papersBySession.set(sid, list)
  }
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
        breakdown: papersBySession.get(s.id) ?? [],
      }
    })

  // --- wrong answers not yet put right (never fails the whole page)
  let openMistakeCount: number | null = null
  try {
    openMistakeCount = (await openMistakes(svc, user.id)).size
  } catch (e) {
    console.error('stats mistakes failed', e)
  }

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
      todayAnswered: logs.filter((l) => new Date(l.answered_at).getTime() >= dayStartMs).length,
    },
    streak: { current: streakCurrent, longest: streakLongest },
    week,
    subjects: subjectStats,
    weakTopics,
    recentResults,
    lastPracticeSet,
    advanced,
    theory: await theoryTotals(svc, user.id),
    ...(openMistakeCount === null ? {} : { mistakes: { open: openMistakeCount } }),
  })
}

async function topics(svc: SupabaseClient, body: Record<string, unknown>): Promise<Response> {
  const subjectCode = String(body.subjectCode ?? '').toUpperCase()
  if (!subjectCode) return error('bad_request', 'subjectCode is required')

  const { data: subject } = await svc.from('subjects').select('id').eq('code', subjectCode).maybeSingle()
  if (!subject) return json({ topics: [] })

  const topicRows = await fetchAll<{ id: string; code: string; name: string }>((from, to) =>
    svc
      .from('topics')
      .select('id, code, name')
      .eq('subject_id', subject.id as string)
      .order('name', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to),
  )

  // Live questions per topic. `kind: 'theory'` lists topics by their theory questions; the
  // default lists objective questions. The database counts them (`topic_question_counts`,
  // migration 0008); without that function every row of the subject is read and counted here.
  const theory = String(body.kind ?? '') === 'theory'
  const counts = new Map<string, number>()
  let objectiveTotal = 0
  let theoryTotal = 0

  const { data: countRows, error: countErr } = await svc.rpc('topic_question_counts', { p_subject: subject.id as string })
  if (!countErr && Array.isArray(countRows)) {
    for (const r of countRows as { topic_id: string; objective_count: number; theory_count: number }[]) {
      const objective = Number(r.objective_count) || 0
      const essays = Number(r.theory_count) || 0
      objectiveTotal += objective
      theoryTotal += essays
      const n = theory ? essays : objective
      if (r.topic_id && n > 0) counts.set(r.topic_id, n)
    }
  } else {
    if (countErr && !rpcMissing(countErr)) return error('query_failed', 'Could not load topics', 500)
    const qRows = await fetchAll<{ topic_id: string | null; type: string }>((from, to) =>
      svc
        .from('questions')
        .select('id, topic_id, type, topics!inner(subject_id)')
        .eq('status', 'published')
        .eq('topics.subject_id', subject.id as string)
        .order('id', { ascending: true })
        .range(from, to),
    )
    for (const q of qRows) {
      const isTheory = q.type === 'theory'
      if (isTheory) theoryTotal++
      else objectiveTotal++
      if (!q.topic_id || isTheory !== theory) continue
      counts.set(q.topic_id, (counts.get(q.topic_id) ?? 0) + 1)
    }
  }

  const list = topicRows
    .map((t) => ({
      code: t.code as string,
      name: t.name as string,
      count: counts.get(t.id as string) ?? 0,
    }))
    .filter((t) => t.count > 0)

  return json({ topics: list, objectiveTotal, theoryTotal })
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
    .select('id, user_id, status, mode, template_id, started_at, expires_at, submitted_at, score, total')
    .eq('id', sessionId)
    .maybeSingle()
  if (!session || session.user_id !== user.id) return error('not_found', 'Session not found', 404)
  if (session.status === 'in_progress' && new Date(session.expires_at as string).getTime() <= Date.now()) {
    // Time is up: close it here so the learner sees the result they came for.
    await scoreAndClose(svc, session, true)
    session.status = 'auto_submitted'
  }
  if (session.status === 'in_progress') {
    return error('still_in_progress', 'Answers are hidden until the session is submitted', 409)
  }

  const { data: sqs } = await svc
    .from('session_questions')
    .select('id, position, question_id, snapshot')
    .eq('session_id', sessionId)
    .order('position', { ascending: true })

  const sqIds = (sqs ?? []).map((s) => s.id)
  const resps = await fetchByIds<{ session_question_id: string; selected_label: string | null; is_correct: boolean | null }>(
    sqIds as string[],
    (batch) => svc.from('responses').select('session_question_id, selected_label, is_correct').in('session_question_id', batch),
  )
  const respBySq = new Map(resps.map((r) => [r.session_question_id, r]))

  const qids = [...new Set((sqs ?? []).map((s) => s.question_id as string))]
  const qRows = await fetchByIds<{
    id: string
    explanation: string | null
    question_options: { label: string; content: string; position: number; is_correct: boolean }[] | null
  }>(qids, (batch) =>
    svc.from('questions').select('id, explanation, question_options(label, content, position, is_correct)').in('id', batch),
  )
  const qById = new Map(qRows.map((q) => [q.id, q]))

  const { data: result } = await svc
    .from('exam_results')
    .select('id, total_score, max_score, duration_seconds, submitted_at')
    .eq('session_id', sessionId)
    .maybeSingle()

  let title: string | null = null
  if (session.template_id) {
    const { data: tpl } = await svc
      .from('mock_templates')
      .select('title')
      .eq('id', session.template_id as string)
      .maybeSingle()
    title = (tpl?.title as string | undefined) ?? null
  }

  const questions = (sqs ?? []).map((s) => {
    const snap = s.snapshot as {
      stem: string
      options: { label: string; content: string }[]
      bankCode?: string
      subjectName?: string
    }
    const resp = respBySq.get(s.id)
    const q = qById.get(s.question_id as string)
    const options = [...(q?.question_options ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((o) => ({ label: o.label, content: o.content, correct: o.is_correct === true }))
    const correctOpt = options.find((o) => o.correct)
    return {
      position: s.position,
      bankCode: snap.bankCode ?? null,
      subjectName: snap.subjectName ?? null,
      stem: snap.stem,
      // The snapshot is what the learner saw; fall back to it if the question was since removed.
      options: options.length ? options : snap.options.map((o) => ({ label: o.label, content: o.content, correct: false })),
      selectedLabel: resp?.selected_label ?? null,
      correctLabel: correctOpt?.label ?? null,
      isCorrect: resp?.is_correct === true,
      explanation: (q?.explanation as string | null) ?? '',
    }
  })

  // The mock before this one, for "up 14 on your last mock".
  let previous: { sessionId: string; score: number; total: number; breakdown: unknown[] } | null = null
  if (session.mode === 'mock') {
    const { data: before } = await svc
      .from('exam_sessions')
      .select('id, score, total')
      .eq('user_id', user.id)
      .eq('mode', 'mock')
      .neq('status', 'in_progress')
      .lt('started_at', session.started_at as string)
      .order('started_at', { ascending: false })
      .limit(1)
    const prev = before?.[0]
    if (prev) {
      const { data: prevResult } = await svc
        .from('exam_results')
        .select('id, total_score, max_score')
        .eq('session_id', prev.id as string)
        .maybeSingle()
      const prevTotal = (prevResult?.max_score as number | undefined) ?? (prev.total as number | null) ?? 0
      if (prevTotal > 0) {
        previous = {
          sessionId: prev.id as string,
          score: (prevResult?.total_score as number | undefined) ?? (prev.score as number | null) ?? 0,
          total: prevTotal,
          breakdown: prevResult ? await storedBreakdown(svc, prevResult.id as string) : [],
        }
      }
    }
  }

  // Wrong answers of this mock that have not been put right in practice since.
  let retryable: number | null = null
  try {
    const open = await openMistakes(svc, user.id)
    retryable = [...open.values()].filter((m) => m.sessions.has(sessionId)).length
  } catch (e) {
    console.error('result mistakes failed', e)
  }

  return json({
    sessionId,
    score: result?.total_score ?? session.score ?? 0,
    total: result?.max_score ?? session.total ?? 0,
    durationSeconds: result?.duration_seconds ?? null,
    submittedAt: result?.submitted_at ?? session.submitted_at,
    auto: session.status === 'auto_submitted',
    title,
    breakdown: result ? await storedBreakdown(svc, result.id as string) : [],
    questions,
    previous,
    ...(retryable === null ? {} : { retryable }),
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
      const q = r.questions as unknown as {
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

// ---------- mistakes
//
// A mistake is a question the learner answered wrongly — in practice or in a marked mock —
// and has not answered correctly in practice since. Getting it right in a drill clears it;
// getting it wrong again sends it to the back of the queue. Nothing is stored for this: the
// list is worked out from the attempt history that already exists.

interface Mistake {
  questionId: string
  /** Time of the latest wrong answer (ms). */
  lastWrongAt: number
  timesWrong: number
  fromMock: boolean
  /** Mock sessions in which it was answered wrongly. */
  sessions: Set<string>
  topicId: string | null
}

type MistakeLog = { question_id: string | null; is_correct: boolean; answered_at: string }

/** Only questions still served as objective practice can be drilled, so only those count. */
function drillable(q: { status?: string | null; type?: string | null } | null | undefined): boolean {
  return Boolean(q) && q!.status === 'published' && q!.type !== 'theory'
}

async function openMistakes(svc: SupabaseClient, userId: string): Promise<Map<string, Mistake>> {
  type QuestionRef = { status: string | null; type: string | null; topic_id: string | null }
  const one = <T>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null)

  const logs = await fetchAll<MistakeLog & { questions: QuestionRef | QuestionRef[] | null }>((from, to) =>
    svc
      .from('practice_logs')
      .select('id, question_id, is_correct, answered_at, questions(status, type, topic_id)')
      .eq('user_id', userId)
      .order('answered_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, to),
  )

  // Wrong answers in mocks that have been marked. An open mock stays out: its answers are
  // hidden until it is submitted.
  type MockRow = {
    question_id: string
    session_id: string
    questions: QuestionRef | QuestionRef[] | null
    responses: { answered_at: string } | { answered_at: string }[] | null
  }
  const mockRows = await fetchAll<MockRow>(
    (from, to) =>
      svc
        .from('session_questions')
        .select(
          'id, question_id, session_id, questions(status, type, topic_id), exam_sessions!inner(user_id, mode, status), responses!inner(is_correct, answered_at)',
        )
        .eq('exam_sessions.user_id', userId)
        .eq('exam_sessions.mode', 'mock')
        .neq('exam_sessions.status', 'in_progress')
        .eq('responses.is_correct', false)
        .order('id', { ascending: true })
        .range(from, to),
    10000,
  )

  const lastRight = new Map<string, number>()
  const wrong = new Map<string, Mistake>()
  const note = (id: string, at: number, topicId: string | null, session: string | null) => {
    const m = wrong.get(id) ?? { questionId: id, lastWrongAt: 0, timesWrong: 0, fromMock: false, sessions: new Set<string>(), topicId }
    m.lastWrongAt = Math.max(m.lastWrongAt, at)
    m.timesWrong += 1
    if (session) {
      m.fromMock = true
      m.sessions.add(session)
    }
    wrong.set(id, m)
  }

  for (const l of logs) {
    if (!l.question_id) continue
    const at = new Date(l.answered_at).getTime()
    if (l.is_correct) {
      lastRight.set(l.question_id, Math.max(lastRight.get(l.question_id) ?? 0, at))
      continue
    }
    const q = one(l.questions)
    if (drillable(q)) note(l.question_id, at, q?.topic_id ?? null, null)
  }
  for (const r of mockRows) {
    const q = one(r.questions)
    const resp = one(r.responses)
    if (!resp || !drillable(q)) continue
    note(r.question_id, new Date(resp.answered_at).getTime(), q?.topic_id ?? null, r.session_id)
  }

  for (const [id, m] of wrong) {
    if ((lastRight.get(id) ?? 0) >= m.lastWrongAt) wrong.delete(id)
  }
  return wrong
}

/** topic id → subject, for grouping mistakes (a few hundred rows). */
async function topicSubjects(
  svc: SupabaseClient,
): Promise<Map<string, { topic: string; subjectId: string | null; subjectCode: string; subjectName: string }>> {
  const [topicRows, { data: subjects }] = await Promise.all([
    fetchAll<{ id: string; name: string; subject_id: string | null }>((from, to) =>
      svc.from('topics').select('id, name, subject_id').order('id', { ascending: true }).range(from, to),
    ),
    svc.from('subjects').select('id, code, name'),
  ])
  const subjectById = new Map((subjects ?? []).map((s) => [s.id as string, s]))
  return new Map(
    topicRows.map((t) => {
      const s = t.subject_id ? subjectById.get(t.subject_id) : null
      return [
        t.id,
        {
          topic: t.name,
          subjectId: t.subject_id,
          subjectCode: (s?.code as string | undefined) ?? 'MISC',
          subjectName: (s?.name as string | undefined) ?? 'General',
        },
      ]
    }),
  )
}

async function mistakes(svc: SupabaseClient, user: User): Promise<Response> {
  const [open, topics] = await Promise.all([openMistakes(svc, user.id), topicSubjects(svc)])
  const list = [...open.values()].sort((a, b) => b.lastWrongAt - a.lastWrongAt)

  const bySubject = new Map<string, { code: string; name: string; count: number }>()
  for (const m of list) {
    const t = m.topicId ? topics.get(m.topicId) : null
    const code = t?.subjectCode ?? 'MISC'
    const e = bySubject.get(code) ?? { code, name: t?.subjectName ?? 'General', count: 0 }
    e.count += 1
    bySubject.set(code, e)
  }

  // The newest few, with their wording. Answers are not included: the drill shows those.
  const recent = list.slice(0, 30)
  const rows = await fetchByIds<{ id: string; bank_code: string | null; stem: string }>(
    recent.map((m) => m.questionId),
    (batch) => svc.from('questions').select('id, bank_code, stem').in('id', batch),
  )
  const byId = new Map(rows.map((r) => [r.id, r]))

  const plan = await getPlan(svc, user.id)
  const limits = await limitsFor(svc, user.id, plan)

  return json({
    total: list.length,
    subjects: [...bySubject.values()].sort((a, b) => b.count - a.count),
    items: recent
      .map((m) => {
        const q = byId.get(m.questionId)
        const t = m.topicId ? topics.get(m.topicId) : null
        return {
          bankCode: q?.bank_code ?? null,
          stem: q?.stem ?? '',
          subjectCode: t?.subjectCode ?? 'MISC',
          subjectName: t?.subjectName ?? 'General',
          topic: t?.topic ?? null,
          lastWrongAt: new Date(m.lastWrongAt).toISOString(),
          timesWrong: m.timesWrong,
          source: m.fromMock ? 'mock' : 'practice',
        }
      })
      .filter((i) => i.bankCode && i.stem),
    remainingToday: limits.practiceRemainingToday,
  })
}

/** `practice-start` with `mistakes: true`: a set drawn from the learner's open mistakes. */
async function mistakesStart(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
  limit: number,
  remainingToday: number,
): Promise<Response> {
  const sessionId = body.sessionId ? String(body.sessionId) : null
  const subjectCode = body.subjectCode ? String(body.subjectCode).toUpperCase() : null

  let pool: Mistake[]
  try {
    const [open, inExam] = await Promise.all([openMistakes(svc, user.id), openMockQuestionIds(svc, user.id)])
    pool = [...open.values()].filter((m) => !inExam.has(m.questionId))
    if (sessionId) pool = pool.filter((m) => m.sessions.has(sessionId))
    if (subjectCode) {
      const topics = await topicSubjects(svc)
      pool = pool.filter((m) => (m.topicId ? topics.get(m.topicId)?.subjectCode : 'MISC') === subjectCode)
    }
  } catch (e) {
    console.error('mistakes pick failed', e)
    return error('query_failed', 'Could not load questions', 500)
  }
  const done = (questions: StrippedQuestion[], left: number) =>
    json({ mode: 'mistakes', questions, setId: questions.length ? crypto.randomUUID() : null, remainingToday, mistakesLeft: left })
  if (pool.length === 0) return done([], 0)

  // Oldest miss first, so one that is missed again waits its turn behind the others.
  pool.sort((a, b) => a.lastWrongAt - b.lastWrongAt)
  const candidates = pool.slice(0, Math.min(100, limit * 2)).map((m) => m.questionId)

  let details: {
    id: string
    bank_code: string | null
    stem: string
    question_options: { content: string; position: number; is_correct: boolean | null }[] | null
  }[]
  try {
    details = await fetchByIds(candidates, (batch) =>
      svc
        .from('questions')
        .select('id, bank_code, stem, question_options(content, position, is_correct)')
        .eq('status', 'published')
        .in('id', batch),
    )
  } catch (e) {
    console.error('mistakes details failed', e)
    return error('query_failed', 'Could not load questions', 500)
  }
  const order = new Map(candidates.map((id, i) => [id, i]))
  details.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))

  const questions: StrippedQuestion[] = details
    // Only questions that can be marked: two or more options and an answer on file.
    .filter((q) => q.bank_code && (q.question_options ?? []).length >= 2 && (q.question_options ?? []).some((o) => o.is_correct))
    .slice(0, limit)
    .map((q) => ({
      bankCode: q.bank_code as string,
      stem: q.stem,
      options: stripOptions([...(q.question_options ?? [])].sort((a, b) => a.position - b.position)),
    }))
  return done(shuffled(questions), pool.length)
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

  // A cheaper plan would run alongside the better one the buyer already has and add nothing.
  const current = await getPlan(svc, user.id)
  const currentPrice = Number((current.sub?.plans as { price_kobo?: number } | null | undefined)?.price_kobo ?? 0)
  if (current.sub && currentPrice > (plan.price_kobo as number)) {
    return error('plan_included', `Your ${current.code} plan already includes everything in ${plan.name}.`, 409)
  }

  const { data: profile } = await svc
    .from('profiles')
    .select('email')
    .eq('id', user.id)
    .maybeSingle()
  const email = user.email ?? profile?.email
  if (!email) return error('bad_request', 'Account has no email')

  const reference = 'am_' + crypto.randomUUID().replace(/-/g, '').slice(0, 20)
  // Never fall back to localhost: a buyer who has just paid must land back on the real site.
  const siteUrl = (Deno.env.get('SITE_URL') ?? 'https://aceminds.name.ng').replace(/\/+$/, '')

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

/**
 * The only Paystack fields we keep. The full payload carries card details (BIN, last 4,
 * a reusable authorization code) and customer data that we have no reason to store.
 */
function paymentSummary(payload: unknown): Record<string, unknown> {
  const p = (payload ?? {}) as Record<string, unknown>
  const keep = ['id', 'status', 'amount', 'currency', 'paid_at', 'channel', 'gateway_response', 'reference']
  return Object.fromEntries(keep.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]))
}

// NOTE: this helper is duplicated in functions/cbt/index.ts and functions/paystack/index.ts
// (single-file deploys cannot share imports). Keep both copies identical.
/**
 * Mark a Paystack-verified payment as successful exactly once and extend the buyer's plan.
 * The compare-and-set on `status` makes it safe against duplicate webhook deliveries and
 * against the webhook racing the buyer's return to the app. Returns false when another
 * request already activated this payment.
 */
async function activatePaidTransaction(
  // deno-lint-ignore no-explicit-any
  svc: any,
  txId: string,
  verified: unknown,
): Promise<boolean> {
  const { data: claimed, error: claimErr } = await svc
    .from('payment_transactions')
    .update({ status: 'success', verified_at: new Date().toISOString(), raw: paymentSummary(verified) })
    .eq('id', txId)
    .in('status', ['pending', 'failed'])
    .select('id, user_id, plan_id, plans(code, duration_days)')
  if (claimErr) throw new Error(claimErr.message)
  const tx = claimed?.[0] as
    | { id: string; user_id: string; plan_id: string | null; plans: { code: string; duration_days: number } | null }
    | undefined
  if (!tx) return false
  const plan = tx.plans
  if (!plan || !tx.plan_id) return true

  const now = Date.now()
  const { data: existing } = await svc
    .from('subscriptions')
    .select('id, current_period_end')
    .eq('user_id', tx.user_id)
    .eq('plan_id', tx.plan_id)
    .in('status', ['active', 'trialing'])
    .order('current_period_end', { ascending: false })
    .limit(1)
    .maybeSingle()

  // Paying again while a period is running adds time on top; it never shortens it.
  const base =
    existing && new Date(existing.current_period_end).getTime() > now
      ? new Date(existing.current_period_end).getTime()
      : now
  const periodEnd = new Date(base + plan.duration_days * 86_400_000).toISOString()

  const { error: subErr } = existing
    ? await svc.from('subscriptions').update({ status: 'active', current_period_end: periodEnd }).eq('id', existing.id)
    : await svc.from('subscriptions').insert({
        user_id: tx.user_id,
        plan_id: tx.plan_id,
        status: 'active',
        started_at: new Date().toISOString(),
        current_period_end: periodEnd,
      })
  if (subErr) {
    // Release the claim so a retry (Paystack re-delivers on non-2xx) can finish the job.
    await svc.from('payment_transactions').update({ status: 'pending', verified_at: null }).eq('id', tx.id)
    throw new Error(subErr.message)
  }
  return true
}

/**
 * Called when the buyer lands back on /upgrade?ref=…: confirms the payment with Paystack
 * right away instead of waiting for the webhook (which can be delayed or misconfigured).
 * Only the owner of the reference can ask, and access is granted only on Paystack's word.
 */
async function checkoutVerify(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  const reference = String(body.reference ?? '')
  if (!/^am_[a-f0-9]{20}$/.test(reference)) return error('bad_request', 'A valid payment reference is required')

  const secret = Deno.env.get('PAYSTACK_SECRET_KEY')
  if (!secret) {
    return error('payments_not_configured', 'Online payment is being activated — check back shortly.', 501)
  }

  const { data: tx } = await svc
    .from('payment_transactions')
    .select('id, user_id, status, amount_kobo, currency')
    .eq('reference', reference)
    .maybeSingle()
  if (!tx || tx.user_id !== user.id) return error('not_found', 'Payment not found', 404)
  if (tx.status === 'success') return json({ status: 'success' })

  const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  })
  const verifyJson = (await verifyRes.json().catch(() => ({}))) as {
    status?: boolean
    data?: { status?: string; amount?: number; currency?: string }
  }
  const v = verifyJson.data
  if (!verifyRes.ok || !verifyJson.status || !v) return json({ status: 'pending' })
  if (v.status !== 'success') {
    // 'abandoned' / 'ongoing' can still complete, so only a definite failure is final.
    return json({ status: v.status === 'failed' || v.status === 'reversed' ? 'failed' : 'pending' })
  }
  if (v.amount !== tx.amount_kobo || (v.currency && v.currency !== tx.currency)) {
    console.error('checkout-verify: amount/currency mismatch', reference, v.amount, v.currency)
    return json({ status: 'failed' })
  }

  await activatePaidTransaction(svc, tx.id as string, v)
  return json({ status: 'success' })
}

// ---------- account (self-service data rights)

/** Everything we hold about the signed-in learner. Read-only; no answer keys, no card data. */
async function accountExport(svc: SupabaseClient, user: User): Promise<Response> {
  const [profile, subs, payments, sessions, results, logs, reports, theory] = await Promise.all([
    svc.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    svc.from('subscriptions').select('status, started_at, current_period_end, plans(code, name)').eq('user_id', user.id),
    svc
      .from('payment_transactions')
      .select('reference, amount_kobo, currency, status, provider, created_at, verified_at, plans(code, name)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    svc
      .from('exam_sessions')
      .select('id, mode, status, started_at, expires_at, submitted_at, score, total')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .limit(2000),
    svc
      .from('exam_results')
      .select('session_id, total_score, max_score, duration_seconds, submitted_at')
      .eq('user_id', user.id)
      .order('submitted_at', { ascending: false })
      .limit(2000),
    svc
      .from('practice_logs')
      .select('answered_at, is_correct, selected_label, set_id, questions(bank_code), subjects(code, name), topics(code, name)')
      .eq('user_id', user.id)
      .order('answered_at', { ascending: false })
      .limit(20000),
    svc
      .from('question_reports')
      .select('reason, detail, status, created_at, questions(bank_code)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    svc
      .from('theory_attempts')
      .select('revealed_at, rating, rated_at, questions(bank_code), subjects(code, name), topics(code, name)')
      .eq('user_id', user.id)
      .order('revealed_at', { ascending: false })
      .limit(20000),
  ])

  return json({
    exportedAt: new Date().toISOString(),
    account: { id: user.id, email: user.email ?? null },
    profile: profile.data ?? null,
    subscriptions: subs.data ?? [],
    payments: payments.data ?? [],
    mockSessions: sessions.data ?? [],
    mockResults: results.data ?? [],
    practiceAnswers: logs.data ?? [],
    questionReports: reports.data ?? [],
    // Empty until migration 0007 (theory practice) is applied.
    theoryAttempts: theory.data ?? [],
    notes:
      'Card details are never stored by AceMinds; payments are processed by Paystack. Lists are capped at the most recent 20,000 practice answers and 2,000 mock sessions.',
  })
}

/**
 * Permanently delete the signed-in account. Study history, plans and reports go with it
 * (foreign keys cascade); payment records are kept without the account link because the
 * law requires them (see the Privacy Policy). The caller must type the account's email.
 */
async function accountDelete(
  svc: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  const confirm = String(body.confirm ?? '').trim().toLowerCase()
  const email = String(user.email ?? '').trim().toLowerCase()
  if (!confirm || !email || confirm !== email) {
    return error('confirmation_required', 'Type the email address of this account to confirm.', 400)
  }

  // A reviewer account is the way into the question bank: removing it is the owner's call.
  const { data: adminRole } = await svc
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .eq('role', 'admin')
    .maybeSingle()
  if (adminRole) {
    return error('admin_account', 'Admin accounts cannot be deleted from the app. Contact the site owner.', 409)
  }

  const { error: delErr } = await svc.auth.admin.deleteUser(user.id)
  if (delErr) {
    console.error('account-delete failed', user.id, delErr.message)
    return error('delete_failed', 'We could not delete the account. Please try again or contact support.', 500)
  }
  return json({ ok: true })
}
