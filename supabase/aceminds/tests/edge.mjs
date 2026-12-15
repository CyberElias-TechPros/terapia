#!/usr/bin/env node
// ============================================================
// AceMinds edge-function tests.
//
// Runs the real `cbt` and `paystack` functions (in Deno) against the real schema (PGlite,
// after the go-live scripts) through a small stand-in for Supabase's REST and Auth
// services (postgrest-lite.mjs), with a stand-in for Paystack. Then walks a learner
// through the app's server calls and checks what comes back and what is stored.
//
//   cd supabase/aceminds/tests && npm install && npm run test:edge      (needs Deno 2)
// ============================================================
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import crypto from 'node:crypto'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { createBackend } from './postgrest-lite.mjs'
import { posthog } from './posthog.mjs' // PostHog exception autocapture (uncaught exceptions and unhandled rejections)

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')
const DENO = process.env.DENO_BIN || 'deno'
const VERBOSE = process.argv.includes('--verbose')

let db
let backend
let restUrl
let cbtPort
let hookPort
let cbtProc
const children = []
let passed = 0
const failures = []
function check(name, actual, expected) {
  const a = JSON.stringify(actual)
  const e = JSON.stringify(expected)
  if (a === e) {
    passed++
    console.log(`  ✓ ${name}`)
  } else {
    failures.push(name)
    console.log(`  ✗ ${name}\n      expected ${e}\n      got      ${a}`)
  }
}
const rows = async (sql, params = []) => (await db.query(sql, params)).rows
const one = async (sql, params = []) => {
  const r = await rows(sql, params)
  return r[0] ? Object.values(r[0])[0] : undefined
}

const PAPER = ['ENG', 'MTH', 'PHY', 'CHM']
const ADMIN = '00000000-0000-4000-8000-0000000000a1'
const AMA = '00000000-0000-4000-8000-0000000000b1'
const BOLA = '00000000-0000-4000-8000-0000000000b2'
const CHIDI = '00000000-0000-4000-8000-0000000000b3'

// Paystack stand-in: remembers what was initialised; tests set what "verify" answers.
const paystack = { initialised: [], verify: new Map(), down: false }
const paystackServer = http.createServer((req, res) => {
  const chunks = []
  req.on('data', (c) => chunks.push(c))
  req.on('end', () => {
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(body))
    }
    if (req.headers.authorization !== 'Bearer sk_test_edge') return send(401, { status: false, message: 'Invalid key' })
    if (paystack.down) return send(503, { status: false, message: 'Service unavailable' })
    if (req.method === 'POST' && req.url === '/transaction/initialize') {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      paystack.initialised.push(body)
      return send(200, { status: true, data: { authorization_url: `https://checkout.paystack.test/${body.reference}`, reference: body.reference } })
    }
    const m = req.url.match(/^\/transaction\/verify\/(.+)$/)
    if (req.method === 'GET' && m) {
      const answer = paystack.verify.get(decodeURIComponent(m[1]))
      return answer ? send(200, { status: true, data: answer }) : send(404, { status: false, message: 'Transaction reference not found' })
    }
    send(404, { status: false })
  })
})
await new Promise((r) => paystackServer.listen(0, '127.0.0.1', r))
const paystackPort = paystackServer.address().port

const freePort = () =>
  new Promise((resolve) => {
    const s = http.createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port
      s.close(() => resolve(p))
    })
  })

function startFunction(name, port, restPort) {
  return new Promise((resolve, reject) => {
    const child = spawn(DENO, ['run', '-A', '--quiet', path.join(here, 'edge-host.ts')], {
      env: {
        ...process.env,
        NO_COLOR: '1',
        // tests/package.json is for Node; without this Deno would look for the function's
        // npm imports in tests/node_modules instead of fetching them itself.
        DENO_NO_PACKAGE_JSON: '1',
        PORT: String(port),
        FUNCTION_FILE: path.join(root, 'functions', name, 'index.ts'),
        FAKE_PAYSTACK_URL: `http://127.0.0.1:${paystackPort}`,
        SUPABASE_URL: `http://127.0.0.1:${restPort}`,
        SUPABASE_ANON_KEY: backend.ANON_KEY,
        SUPABASE_SERVICE_ROLE_KEY: backend.SERVICE_KEY,
        PAYSTACK_SECRET_KEY: 'sk_test_edge',
        SITE_URL: 'https://aceminds.test',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    children.push(child)
    let out = ''
    const onData = (d) => {
      out += d
      if (VERBOSE) process.stdout.write(`    [${name}] ${d}`)
      if (out.includes(`listening ${port}`)) resolve(child)
    }
    child.stdout.on('data', onData)
    child.stderr.on('data', onData)
    child.on('exit', (code) => reject(new Error(`${name} function exited (${code}):\n${out}`)))
    child.on('error', (e) => reject(new Error(`could not start Deno (${DENO}): ${e.message}`)))
    child.log = () => out
  })
}

/**
 * A fresh database, the two stand-in services and both functions.
 * goLive = false is the live database as it stands today (migrations 0001–0005, plus the
 * two hand-added columns of 0010) — the state the functions meet when they are deployed
 * BEFORE ops/go-live.sql is run, which is the documented order.
 */
async function boot(goLive) {
  db = new PGlite({ extensions: { pgcrypto } })
  await db.exec(fs.readFileSync(path.join(here, 'supabase-shim.sql'), 'utf8'))
  for (const f of [
    'migrations/0001_rbac_and_exam_content.sql',
    'migrations/0002_users_and_sessions.sql',
    'migrations/0003_billing.sql',
    'migrations/0004_signup_bootstrap.sql',
    'migrations/0005_attempt_history_and_reports.sql',
    'migrations/0010_schema_catch_up.sql',
    'seed.sql',
  ]) {
    await db.exec(read(f))
  }
  await db.exec(fs.readFileSync(path.join(here, 'fixture-live-shape.sql'), 'utf8'))
  if (goLive) await db.exec(read('ops/go-live.sql'))

  // A bank big enough to sit a paper: 12 objective questions in each of four UTME subjects.
  // The answer is the option that reads "right", in a different position from one question
  // to the next.
  await db.exec(`
    insert into topics (code, subject_id, name)
    select 'edge-' || lower(s.code), s.id, 'Edge test topic' from subjects s where s.code in ('ENG', 'MTH', 'PHY', 'CHM');
    insert into questions (bank_code, topic_id, type, status, stem, explanation)
    select 'edge-' || lower(s.code) || '-' || n, t.id, 'mcq', 'published',
           s.code || ' question ' || n || ': which option is right?', 'Because it is the right one (' || n || ').'
    from subjects s join topics t on t.subject_id = s.id and t.code = 'edge-' || lower(s.code)
    cross join generate_series(1, 12) n
    where s.code in ('ENG', 'MTH', 'PHY', 'CHM');
    insert into question_options (question_id, label, content, position, is_correct)
    select q.id, chr(64 + p), case when p = 1 + (length(q.bank_code) + right(q.bank_code, 1)::int) % 4 then 'right' else 'wrong ' || p end,
           p, p = 1 + (length(q.bank_code) + right(q.bank_code, 1)::int) % 4
    from questions q cross join generate_series(1, 4) p
    where q.bank_code like 'edge-%';

    insert into auth.users (id, email) values ('${ADMIN}', 'admin@example.test');   -- first account becomes the admin
    insert into auth.users (id, email, raw_user_meta_data) values
      ('${AMA}', 'ama@example.test', '{"full_name":"Ama Test"}'),
      ('${BOLA}', 'bola@example.test', '{"full_name":"Bola Test"}'),
      ('${CHIDI}', 'chidi@example.test', '{"full_name":"Chidi Test"}');
    update profiles set exam_type = 'utme', onboarded = true,
           subjects = (select array_agg(id order by code) from subjects where code in ('ENG', 'MTH', 'PHY', 'CHM'))
    where id in ('${AMA}', '${BOLA}');
    update profiles set exam_type = 'ssce', onboarded = true,
           subjects = (select array_agg(id order by code) from subjects where code in ('ENG', 'MTH'))
    where id = '${CHIDI}';
  `)

  backend = await createBackend(db)
  const restPort = await backend.listen(0)
  restUrl = `http://127.0.0.1:${restPort}`
  cbtPort = await freePort()
  hookPort = await freePort()
  ;[cbtProc] = await Promise.all([startFunction('cbt', cbtPort, restPort), startFunction('paystack', hookPort, restPort)])
}

async function shutdown() {
  for (const c of children.splice(0)) {
    c.removeAllListeners('exit')
    c.kill('SIGKILL')
  }
  if (backend) await backend.close()
  if (db) await db.close()
}

async function call(uid, body, headers) {
  const res = await fetch(`http://127.0.0.1:${cbtPort}/`, {
    method: 'POST',
    headers: headers ?? { 'Content-Type': 'application/json', Authorization: `Bearer ${backend.tokenFor(uid)}` },
    body: JSON.stringify(body),
  })
  const text = await res.text()
  let data = null
  try {
    data = JSON.parse(text)
  } catch {
    /* not JSON */
  }
  return { status: res.status, data, text, code: data?.error?.code ?? null }
}
async function webhook(event, { secret = 'sk_test_edge' } = {}) {
  const body = JSON.stringify(event)
  const res = await fetch(`http://127.0.0.1:${hookPort}/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-paystack-signature': crypto.createHmac('sha512', secret).update(body).digest('hex') },
    body,
  })
  return { status: res.status, data: await res.json().catch(() => null) }
}
const rightIndex = async (bankCode) =>
  Number(
    await one(
      `select o.position - 1 from question_options o join questions q on q.id = o.question_id where q.bank_code = $1 and o.is_correct`,
      [bankCode],
    ),
  )

async function main() {
  console.log('\nAfter ops/go-live.sql')
  // ---------- who may call ----------
  console.log('\nWho may call')
  check('no token → 401', (await call(AMA, { action: 'me' }, { 'Content-Type': 'application/json' })).status, 401)
  check('a token for nobody → 401', (await call('00000000-0000-4000-8000-00000000dead', { action: 'me' })).status, 401)
  check('an unknown action is refused', (await call(AMA, { action: 'drop-everything' })).code, 'unknown_action')

  const me = await call(AMA, { action: 'me' })
  if (VERBOSE) console.log(JSON.stringify(me.data, null, 1))
  check('a new account is on the free plan', [me.status, me.data?.plan?.code], [200, 'free'])
  check('… with the free allowances', [me.data?.limits?.practiceRemainingToday, me.data?.limits?.mocksRemainingToday, me.data?.limits?.theoryRemainingToday], [20, 1, 10])

  // ---------- practice ----------
  console.log('\nPractice')
  const topics = await call(AMA, { action: 'topics', subjectCode: 'ENG' })
  if (VERBOSE) console.log(JSON.stringify(topics.data).slice(0, 600))
  const liveIn = async (code, theory = false) =>
    Number(
      await one(
        `select count(*) from questions q join topics t on t.id = q.topic_id join subjects s on s.id = t.subject_id
         where s.code = $1 and q.status = 'published' and (q.type = 'theory') = $2`,
        [code, theory],
      ),
    )
  const subjectsOf = async (codes) =>
    (
      await rows(
        `select distinct s.code from questions q join topics t on t.id = q.topic_id join subjects s on s.id = t.subject_id where q.bank_code = any($1) order by 1`,
        [codes],
      )
    ).map((r) => r.code)
  check('topics come with live question counts', [topics.status, topics.data?.objectiveTotal, topics.data?.theoryTotal], [200, await liveIn('ENG'), await liveIn('ENG', true)])

  // Pictures (migration 0011): two images on every English question, the second one first
  // by position, plus a sound file that must never be sent as a picture.
  await db.exec(`
    insert into question_assets (question_id, storage_path, mime_type, alt_text, position)
    select q.id, 'eng/' || q.bank_code || ' b.png', 'image/png', 'Second drawing', 2
      from questions q join topics t on t.id = q.topic_id join subjects s on s.id = t.subject_id where s.code = 'ENG';
    insert into question_assets (question_id, storage_path, mime_type, alt_text, position)
    select q.id, 'eng/' || q.bank_code || '.png', 'image/png', 'A labelled drawing of a leaf', 1
      from questions q join topics t on t.id = q.topic_id join subjects s on s.id = t.subject_id where s.code = 'ENG';
    insert into question_assets (question_id, storage_path, mime_type, position)
    select q.id, 'eng/' || q.bank_code || '.mp3', 'audio/mpeg', 0
      from questions q join topics t on t.id = q.topic_id join subjects s on s.id = t.subject_id where s.code = 'ENG';
  `)
  const pictureShape = (q) => [
    q.pictures?.length,
    q.pictures?.[0]?.url === `${restUrl}/storage/v1/object/public/question-pictures/eng/${encodeURIComponent(q.bankCode)}.png`,
    q.pictures?.[0]?.alt,
    q.pictures?.[1]?.url.endsWith(`${encodeURIComponent(q.bankCode + ' b')}.png`),
  ]
  const GOOD_PICTURES = [2, true, 'A labelled drawing of a leaf', true]

  const set = await call(AMA, { action: 'practice-start', subjectCode: 'ENG', limit: 5 })
  if (VERBOSE) console.log(JSON.stringify(set.data).slice(0, 600))
  check('… each question comes with its pictures, in order, images only', [...new Set(set.data.questions.map((q) => JSON.stringify(pictureShape(q))))], [JSON.stringify(GOOD_PICTURES)])
  check('a link to another site can never be stored as a picture', await rows(`insert into question_assets (question_id, storage_path, mime_type) select id, 'https://example.test/x.png', 'image/png' from questions limit 1`).then(() => 'stored', (e) => /question_assets_path_is_local/.test(String(e.message)) ? 'refused' : String(e.message)), 'refused')
  check('a practice set is the size asked for', [set.status, set.data?.questions?.length], [200, 5])
  check('… every question is from the subject asked for', await subjectsOf(set.data.questions.map((x) => x.bankCode)), ['ENG'])
  check('… and carries no answer', /is_correct|correct|explanation|Because it is/i.test(set.text), false)

  const first = set.data.questions[0]
  const right = await rightIndex(first.bankCode)
  const good = await call(AMA, { action: 'practice-check', bankCode: first.bankCode, choice: right, setId: set.data.setId })
  check('a right answer is marked right, with the explanation', [good.data?.isCorrect, good.data?.correctLabel, good.data?.explanation], [
    true,
    'ABCD'[right],
    await one(`select explanation from questions where bank_code = $1`, [first.bankCode]),
  ])
  const second = set.data.questions[1]
  const wrong = (await rightIndex(second.bankCode)) === 0 ? 1 : 0
  const bad = await call(AMA, { action: 'practice-check', bankCode: second.bankCode, choice: wrong, setId: set.data.setId })
  check('a wrong answer is marked wrong and shown the right one', [bad.data?.isCorrect, bad.data?.correctLabel], [false, 'ABCD'[await rightIndex(second.bankCode)]])
  check('an option that does not exist is refused', (await call(AMA, { action: 'practice-check', bankCode: first.bankCode, choice: 9, setId: set.data.setId })).code, 'bad_choice')
  check('both answers are logged for the learner', await one(`select count(*)::int from practice_logs where user_id = $1`, [AMA]), 2)
  const review = await call(AMA, { action: 'practice-review', setId: set.data.setId })
  check('the set review lists the one missed question', [review.status, review.data?.wrong?.length, review.data?.wrong?.[0]?.bankCode], [200, 1, second.bankCode])
  check('the daily allowance goes down by the questions answered', (await call(AMA, { action: 'me' })).data?.limits?.practiceRemainingToday, 18)

  const theoryCode = 'fx-theory-guide'
  check('a question with options but no answer on file cannot be checked', (await call(AMA, { action: 'practice-check', bankCode: 'fx-key-prose', choice: 0, setId: set.data.setId })).code, 'not_markable')
  const bioSet = await call(AMA, { action: 'practice-start', subjectCode: 'BIO', limit: 50 })
  const bioTypes = await rows(`select distinct type::text from questions where bank_code = any($1)`, [bioSet.data.questions.map((x) => x.bankCode)])
  check('practice never serves a question that cannot be marked', bioTypes.map((r) => r.type), ['mcq'])

  // Use up the free allowance: 20 different questions in a day.
  let used = 2
  for (const subject of ['MTH', 'PHY']) {
    const more = await call(AMA, { action: 'practice-start', subjectCode: subject, limit: 12 })
    for (const item of more.data.questions) {
      if (used >= 20) break
      const r = await call(AMA, { action: 'practice-check', bankCode: item.bankCode, choice: 0, setId: more.data.setId })
      if (r.status === 200) used++
    }
  }
  const spent = await call(AMA, { action: 'practice-start', subjectCode: 'CHM', limit: 5 })
  if (VERBOSE) console.log('after the allowance:', spent.status, spent.text.slice(0, 300))
  check('after 20 questions the free plan stops new practice for the day', [spent.status, spent.code], [402, 'practice_limit'])
  const over = await call(AMA, { action: 'practice-check', bankCode: 'edge-chm-1', choice: 0, setId: null })
  if (VERBOSE) console.log('check past the allowance:', over.status, over.text.slice(0, 300))
  check('… and a 21st question cannot be checked either', over.status, 402)

  // ---------- theory ----------
  console.log('\nTheory practice (self-marked)')
  const theory = await call(AMA, { action: 'theory-start', subjectCode: 'BIO', limit: 5 })
  if (VERBOSE) console.log(JSON.stringify(theory.data).slice(0, 700))
  check('theory questions are served', [theory.status, theory.data?.questions?.length > 0, theory.data?.remainingToday], [200, true, 10])
  const theoryTypes = await rows(`select distinct type::text from questions where bank_code = any($1)`, [theory.data.questions.map((x) => x.bankCode)])
  check('… only theory questions', theoryTypes.map((r) => r.type), ['theory'])
  check('… without their marking guides', /Movement of water molecules/.test(theory.text), false)
  const reveal = await call(AMA, { action: 'theory-reveal', bankCode: theoryCode })
  check('revealing shows the guide and counts toward the day', [reveal.status, /Movement of water molecules/.test(reveal.data?.guide ?? ''), reveal.data?.remainingToday], [200, true, 9])
  const revealAgain = await call(AMA, { action: 'theory-reveal', bankCode: theoryCode })
  check('revealing the same question again is the same attempt and does not count twice', [revealAgain.data?.remainingToday, revealAgain.data?.attemptId === reveal.data.attemptId], [9, true])
  const rate = await call(AMA, { action: 'theory-rate', attemptId: reveal.data.attemptId, rating: 'partly' })
  check('the learner marks their own answer', [rate.status, await one(`select rating::text from theory_attempts where id = $1`, [reveal.data.attemptId])], [200, 'partly'])
  check('a made-up rating is refused', (await call(AMA, { action: 'theory-rate', attemptId: reveal.data.attemptId, rating: 'perfect' })).code, 'bad_request')
  check("another learner cannot rate someone else's attempt", (await call(BOLA, { action: 'theory-rate', attemptId: reveal.data.attemptId, rating: 'got_it' })).code, 'not_found')

  // ---------- mock exam ----------
  console.log('\nMock exam')
  const info = await call(AMA, { action: 'mock-info' })
  if (VERBOSE) console.log(JSON.stringify(info.data).slice(0, 700))
  check('the paper is built from the learner\'s four subjects', [info.status, info.data?.mode], [200, 'profile_subjects'])
  const mock = await call(AMA, { action: 'mock-start' })
  if (VERBOSE) console.log(JSON.stringify({ ...mock.data, questions: mock.data?.questions?.slice(0, 2) }).slice(0, 900))
  let available = 0
  for (const code of PAPER) available += await liveIn(code)
  check('a mock starts with every available question of the four papers', [mock.status, mock.data?.questions?.length], [200, available])
  check('… English first', mock.data.questions.slice(0, await liveIn('ENG')).every((x) => x.subjectCode === 'ENG'), true)
  check('… no answers in the paper', /is_correct|"correct|explanation/i.test(mock.text), false)
  check('… English questions carry their pictures, the other papers none', [
    [...new Set(mock.data.questions.filter((x) => x.subjectCode === 'ENG').map((q) => JSON.stringify(pictureShape(q))))],
    mock.data.questions.filter((x) => x.subjectCode !== 'ENG').some((q) => 'pictures' in q),
  ], [[JSON.stringify(GOOD_PICTURES)], false])
  const session = await rows(`select status::text, extract(epoch from (expires_at - started_at))::int as seconds from exam_sessions where id = $1`, [mock.data.sessionId])
  check('… and a server-side deadline scaled to its length (a 2-hour, 180-question paper)', [session[0].status, session[0].seconds], ['in_progress', Math.round((7200 * available) / 180)])
  check('starting again resumes the same sitting', (await call(AMA, { action: 'mock-start' })).data?.sessionId, mock.data.sessionId)

  // Answer 30 right, 10 wrong, leave 8 blank.
  const paper = mock.data.questions
  const key = new Map(
    (
      await rows(
        `select sq.id, o.position - 1 as right_index
         from session_questions sq join question_options o on o.question_id = sq.question_id and o.is_correct
         where sq.session_id = $1`,
        [mock.data.sessionId],
      )
    ).map((r) => [r.id, Number(r.right_index)]),
  )
  for (let i = 0; i < 40; i++) {
    const item = paper[i]
    const correct = key.get(item.sqId)
    const choice = i < 30 ? correct : (correct + 1) % 4
    const saved = await call(AMA, { action: 'answer', sessionId: mock.data.sessionId, questionId: item.sqId, choice })
    if (saved.status !== 200) throw new Error(`answer ${i} failed: ${saved.text}`)
  }
  check("another learner cannot answer in someone else's sitting", (await call(BOLA, { action: 'answer', sessionId: mock.data.sessionId, questionId: paper[0].sqId, choice: 0 })).code, 'not_found')
  const restored = await call(AMA, { action: 'mock-restore' })
  check('a reload brings back the sitting and the answers so far', [restored.data?.session?.sessionId, Object.keys(restored.data?.session?.answers ?? {}).length], [mock.data.sessionId, 40])
  const leakA = await call(AMA, { action: 'practice-check', bankCode: paper[0].bankCode, choice: 0, setId: null })
  const leakB = await call(AMA, { action: 'theory-reveal', bankCode: paper[0].bankCode })
  check('practice and theory refuse to show the answer to a question of the open exam', [leakA.code, leakB.code, /correctLabel|"answer"/.test(leakA.text + leakB.text)], ['in_open_mock', 'in_open_mock', false])
  check('answers are hidden while the sitting is open', (await call(AMA, { action: 'result-get', sessionId: mock.data.sessionId })).code, 'still_in_progress')

  const result = await call(AMA, { action: 'submit', sessionId: mock.data.sessionId })
  if (VERBOSE) console.log(JSON.stringify(result.data).slice(0, 900))
  check('the server marks the paper: 30 right, 10 wrong, the rest blank', [result.status, result.data?.score, result.data?.total], [200, 30, available])
  const again = await call(AMA, { action: 'submit', sessionId: mock.data.sessionId })
  check('submitting twice gives the same result and stores one', [again.data?.score, await one(`select count(*)::int from exam_results where session_id = $1`, [mock.data.sessionId])], [30, 1])
  check('no answer is accepted after submission', (await call(AMA, { action: 'answer', sessionId: mock.data.sessionId, questionId: paper[45].sqId, choice: 0 })).code, 'closed')
  const detail = await call(AMA, { action: 'result-get', sessionId: mock.data.sessionId })
  if (VERBOSE) console.log(JSON.stringify(detail.data).slice(0, 900))
  check('the review opens after submission, with answers and explanations', [detail.status, /Because it is the right one/.test(detail.text)], [200, true])
  check('… and the pictures', detail.data.questions.filter((q) => q.pictures).length, mock.data.questions.filter((x) => x.subjectCode === 'ENG').length)
  check("another learner cannot open someone else's result", (await call(BOLA, { action: 'result-get', sessionId: mock.data.sessionId })).status, 404)
  const secondMock = await call(AMA, { action: 'mock-start' })
  if (VERBOSE) console.log('second mock:', secondMock.status, secondMock.text.slice(0, 200))
  check('the free plan allows one mock a day', [secondMock.status, secondMock.code], [402, 'mock_limit'])

  const stats = await call(AMA, { action: 'stats' })
  if (VERBOSE) console.log(JSON.stringify(stats.data).slice(0, 1200))
  if (VERBOSE) console.log('stats.theory:', JSON.stringify(stats.data?.theory))
  check('progress adds up what was done', [stats.status, stats.data?.totals?.answered, stats.data?.totals?.mockCount, stats.data?.totals?.bestPercent], [200, 20, 1, Math.round((30 / available) * 100)])

  // ---------- mistakes ----------
  console.log('\nMistakes (wrong answers not yet put right)')
  // Worked out independently of the function, straight from the attempt history.
  const openMistakeCodes = async (uid) =>
    (
      await rows(
        `with wrongs as (
           select l.question_id, l.answered_at from practice_logs l where l.user_id = $1 and not l.is_correct
           union all
           select sq.question_id, r.answered_at
           from session_questions sq
           join exam_sessions s on s.id = sq.session_id
           join responses r on r.session_question_id = sq.id
           where s.user_id = $1 and s.status <> 'in_progress' and r.is_correct = false
         ),
         last_wrong as (select question_id, max(answered_at) as at from wrongs group by 1),
         last_right as (select question_id, max(answered_at) as at from practice_logs where user_id = $1 and is_correct group by 1)
         select q.bank_code
         from last_wrong w join questions q on q.id = w.question_id
         left join last_right r on r.question_id = w.question_id
         where q.status = 'published' and q.type <> 'theory' and (r.at is null or r.at < w.at)
         order by 1`,
        [uid],
      )
    ).map((r) => r.bank_code)
  const mockWrong = paper.slice(30, 40).map((x) => x.bankCode).sort()
  const expectedOpen = await openMistakeCodes(AMA)
  const vault = await call(AMA, { action: 'mistakes' })
  if (VERBOSE) console.log(JSON.stringify(vault.data).slice(0, 900))
  check('the list counts every wrong answer not yet put right, from practice and from the mock', [vault.status, vault.data?.total], [200, expectedOpen.length])
  check('… the ten wrong mock answers are among them', mockWrong.every((code) => expectedOpen.includes(code)), true)
  const vaultCodes = (vault.data?.items ?? []).map((i) => i.bankCode)
  check('… a question missed in practice is listed, one answered right is not', [expectedOpen.includes(second.bankCode), expectedOpen.includes(first.bankCode)], [true, false])
  check('… the newest are shown with their wording and where they were missed', [
    vaultCodes.length,
    vaultCodes.every((code) => expectedOpen.includes(code)),
    (vault.data?.items ?? []).find((i) => mockWrong.includes(i.bankCode))?.source,
  ], [Math.min(30, expectedOpen.length), true, 'mock'])
  check('… grouped by subject, adding up to the total', (vault.data?.subjects ?? []).reduce((n, x) => n + x.count, 0), expectedOpen.length)
  check('… and no answer is given away', /is_correct|correctLabel|explanation|Because it is/i.test(vault.text), false)
  check('progress carries the same count', stats.data?.mistakes?.open, expectedOpen.length)
  check('the mock result says how many of its wrong answers can be retried, and has no earlier mock to compare with', [detail.data?.retryable, detail.data?.previous], [10, null])
  check('a drill uses the daily allowance like any practice', (await call(AMA, { action: 'practice-start', mistakes: true, limit: 5 })).code, 'practice_limit')
  check('another learner has no mistakes of their own yet', (await call(BOLA, { action: 'mistakes' })).data?.total, 0)

  // ---------- reports ----------
  console.log('\nReporting a question')
  const report = await call(AMA, { action: 'report', bankCode: 'edge-eng-1', reason: 'wrong_answer', detail: 'B looks right to me' })
  if (VERBOSE) console.log('report:', report.status, report.text.slice(0, 200))
  check('a report is filed for the admin', [report.status, await one(`select count(*)::int from question_reports where user_id = $1`, [AMA])], [200, 1])
  const dup = await call(AMA, { action: 'report', bankCode: 'edge-eng-1', reason: 'wrong_answer', detail: 'again' })
  check('the same report twice is one report', [dup.data?.duplicate ?? null, await one(`select count(*)::int from question_reports where user_id = $1`, [AMA])], [true, 1])

  // ---------- one-subject papers (WAEC / NECO / university) ----------
  console.log('\nOne-subject mock papers')
  const waec = await call(CHIDI, { action: 'mock-info' })
  if (VERBOSE) console.log(JSON.stringify(waec.data).slice(0, 500))
  check('a WAEC candidate chooses which subject to sit', [waec.status, waec.data?.mode, (waec.data?.choices ?? []).map((c) => c.code).sort()], [200, 'single_subject', ['ENG', 'MTH']])
  check('… starting without choosing is refused', (await call(CHIDI, { action: 'mock-start' })).code, 'subject_required')
  check('… as is a subject that is not one of theirs', (await call(CHIDI, { action: 'mock-start', subjectCode: 'BIO' })).code, 'bad_subject')
  const waecMock = await call(CHIDI, { action: 'mock-start', subjectCode: 'MTH' })
  check('… the paper is that subject only', [waecMock.status, await subjectsOf(waecMock.data.questions.map((x) => x.bankCode)), waecMock.data.questions.length], [
    200,
    ['MTH'],
    Math.min(50, await liveIn('MTH')),
  ])
  const during = await call(CHIDI, { action: 'practice-start', subjectCode: 'MTH', limit: 50 })
  const overlap = during.data.questions.filter((x) => waecMock.data.questions.some((m) => m.bankCode === x.bankCode))
  check('practice hands out no question of the exam that is open', [during.status, overlap.length], [200, 0])
  check('… other subjects can still be practised meanwhile', (await call(CHIDI, { action: 'practice-start', subjectCode: 'ENG', limit: 5 })).data?.questions?.length, 5)
  check('only one mock can be open at a time (database rule)', await one(`select count(*)::int from pg_indexes where indexname = 'exam_sessions_one_running_mock'`), 1)

  // ---------- payments ----------
  console.log('\nPayments (Paystack stand-in)')
  const planOf = async (uid) => (await call(uid, { action: 'me' })).data?.plan?.code
  const txOf = async (reference) => (await rows(`select status::text, user_id, amount_kobo from payment_transactions where reference = $1`, [reference]))[0]

  const pay1 = await call(BOLA, { action: 'checkout', planCode: 'basic' })
  if (VERBOSE) console.log('checkout:', pay1.status, pay1.text.slice(0, 300), JSON.stringify(paystack.initialised[0]))
  const ref1 = pay1.data?.reference
  const sent = paystack.initialised[0] ?? {}
  check('checkout asks Paystack for the plan price, for this account', [pay1.status, sent.amount, sent.email, sent.callback_url], [
    200,
    150000,
    'bola@example.test',
    `https://aceminds.test/upgrade?ref=${ref1}`,
  ])
  check('… and records a pending payment', (await txOf(ref1))?.status, 'pending')
  check('free plan needs no checkout', (await call(BOLA, { action: 'checkout', planCode: 'free' })).code, 'bad_request')
  check('coming back before paying leaves the plan as it was', [(await call(BOLA, { action: 'checkout-verify', reference: ref1 })).data?.status, await planOf(BOLA)], ['pending', 'free'])
  check("another account cannot claim someone else's payment", (await call(AMA, { action: 'checkout-verify', reference: ref1 })).code, 'not_found')

  const event = (reference, amount) => ({ event: 'charge.success', data: { reference, amount, currency: 'NGN', status: 'success' } })
  check('a webhook with a bad signature is refused', [(await webhook(event(ref1, 150000), { secret: 'not-the-key' })).status, await planOf(BOLA)], [401, 'free'])

  // The webhook says "paid", Paystack itself says nothing was paid: no access.
  const forged = await webhook(event(ref1, 150000))
  check('a correctly signed webhook is still checked with Paystack', [forged.data?.verified ?? null, await planOf(BOLA)], [false, 'free'])

  // Paid, but less than the plan costs.
  const pay2 = await call(BOLA, { action: 'checkout', planCode: 'basic' })
  const ref2 = pay2.data?.reference
  paystack.verify.set(ref2, { status: 'success', amount: 100, currency: 'NGN', reference: ref2, authorization: { last4: '4081', authorization_code: 'AUTH_secret' } })
  const under = await webhook(event(ref2, 100))
  check('paying the wrong amount never unlocks the plan', [under.data?.reason ?? null, (await txOf(ref2))?.status, await planOf(BOLA)], ['amount_mismatch', 'failed', 'free'])

  // Paystack is down when the webhook arrives: ask it to send the event again.
  const pay3 = await call(BOLA, { action: 'checkout', planCode: 'basic' })
  const ref3 = pay3.data?.reference
  paystack.verify.set(ref3, { status: 'success', amount: 150000, currency: 'NGN', reference: ref3, paid_at: '2026-12-13T10:00:00Z', channel: 'card', authorization: { last4: '4081', authorization_code: 'AUTH_secret' } })
  paystack.down = true
  const downHook = await webhook(event(ref3, 150000))
  check('if Paystack cannot confirm just now, the webhook is asked for again and the payment stays pending', [downHook.status, (await txOf(ref3))?.status], [503, 'pending'])
  paystack.down = false

  const paid = await webhook(event(ref3, 150000))
  const bolaMe = await call(BOLA, { action: 'me' })
  if (VERBOSE) console.log('paid me:', JSON.stringify(bolaMe.data))
  check('a confirmed payment unlocks the plan', [paid.data?.activated ?? null, bolaMe.data?.plan?.code, bolaMe.data?.limits?.practiceRemainingToday], [true, 'basic', -1])
  const period = async (uid) => String(await one(`select current_period_end from subscriptions where user_id = $1 and status = 'active'`, [uid]))
  const days = Math.round((new Date(await period(BOLA)).getTime() - Date.now()) / 86_400_000)
  check('… for the 30 days it pays for', days, 30)
  const before = await period(BOLA)
  const repeat = await webhook(event(ref3, 150000))
  check('the same webhook delivered twice adds no time', [repeat.data?.idempotent ?? null, await period(BOLA), await one(`select count(*)::int from subscriptions where user_id = $1`, [BOLA])], [true, before, 1])
  check('coming back from checkout after the webhook reports success', [(await call(BOLA, { action: 'checkout-verify', reference: ref3 })).data?.status, await period(BOLA)], ['success', before])
  check('card details from Paystack are not stored', /AUTH_secret|4081/.test(JSON.stringify(await rows(`select raw from payment_transactions`))), false)

  // Ama pays and returns to the app before any webhook arrives.
  const pay4 = await call(AMA, { action: 'checkout', planCode: 'premium' })
  const ref4 = pay4.data?.reference
  paystack.verify.set(ref4, { status: 'success', amount: 1000000, currency: 'NGN', reference: ref4 })
  const back = await call(AMA, { action: 'checkout-verify', reference: ref4 })
  check('returning from checkout unlocks the plan without waiting for the webhook', [back.data?.status, await planOf(AMA)], ['success', 'premium'])
  const late = await webhook(event(ref4, 1000000))
  check('… and the webhook that follows changes nothing', [late.data?.idempotent ?? null, await one(`select count(*)::int from subscriptions where user_id = $1`, [AMA])], [true, 1])
  const amaPaid = await call(AMA, { action: 'me' })
  check('a paid plan lifts the daily limits', [amaPaid.data?.limits?.practiceRemainingToday, amaPaid.data?.limits?.mocksRemainingToday, amaPaid.data?.limits?.theoryRemainingToday], [-1, -1, -1])
  check('… so practice continues past 20 questions', (await call(AMA, { action: 'practice-start', subjectCode: 'CHM', limit: 5 })).data?.questions?.length, 5)

  // Drilling mistakes (Ama is now on a plan with no daily limit).
  console.log('\nMistakes drill')
  const drill = await call(AMA, { action: 'practice-start', mistakes: true, sessionId: mock.data.sessionId, limit: 50 })
  if (VERBOSE) console.log(JSON.stringify(drill.data).slice(0, 600))
  check("retrying a mock's wrong answers serves exactly those questions", [drill.status, drill.data?.mode, drill.data?.questions?.map((x) => x.bankCode).sort()], [200, 'mistakes', mockWrong])
  check('… without their answers', /is_correct|correct|explanation|Because it is/i.test(drill.text), false)
  const openBefore = (await openMistakeCodes(AMA)).length
  const [fixed, missedAgain] = drill.data.questions
  await call(AMA, { action: 'practice-check', bankCode: fixed.bankCode, choice: await rightIndex(fixed.bankCode), setId: drill.data.setId })
  await call(AMA, { action: 'practice-check', bankCode: missedAgain.bankCode, choice: ((await rightIndex(missedAgain.bankCode)) + 1) % 4, setId: drill.data.setId })
  const afterDrill = await call(AMA, { action: 'mistakes' })
  check('getting one right takes it off the list; getting one wrong again keeps it', [
    afterDrill.data?.total,
    (await openMistakeCodes(AMA)).length,
    (await call(AMA, { action: 'result-get', sessionId: mock.data.sessionId })).data?.retryable,
  ], [openBefore - 1, openBefore - 1, 9])
  const nextDrill = await call(AMA, { action: 'practice-start', mistakes: true, sessionId: mock.data.sessionId, limit: 8 })
  const nextCodes = nextDrill.data.questions.map((x) => x.bankCode)
  check('the next drill leaves the one just missed again for last', [nextCodes.length, nextCodes.includes(missedAgain.bankCode), nextCodes.includes(fixed.bankCode), nextDrill.data?.mistakesLeft], [8, false, false, 9])
  const mthDrill = await call(AMA, { action: 'practice-start', mistakes: true, subjectCode: 'MTH', limit: 50 })
  const mthExpected = (await rows(
    `select q.bank_code from questions q join topics t on t.id = q.topic_id join subjects s on s.id = t.subject_id where s.code = 'MTH' and q.bank_code = any($1) order by 1`,
    [await openMistakeCodes(AMA)],
  )).map((r) => r.bank_code)
  check('a drill can be kept to one subject', [mthDrill.data?.questions?.map((x) => x.bankCode).sort(), mthExpected.length > 0], [mthExpected, true])
  const others = await call(BOLA, { action: 'practice-start', mistakes: true, sessionId: mock.data.sessionId, limit: 50 })
  check("another learner gets nothing from someone else's mock", [others.status, others.data?.questions?.length], [200, 0])

  const paidMock = await call(AMA, { action: 'mock-start' })
  check('… and another mock can be sat the same day', paidMock.status, 200)
  const duringMock = await call(AMA, { action: 'practice-start', mistakes: true, limit: 50 })
  const inPaper = duringMock.data.questions.filter((x) => paidMock.data.questions.some((m) => m.bankCode === x.bankCode))
  check('a drill hands out no question of the exam that is open', [duringMock.status, inPaper.length], [200, 0])
  const paidResult = await call(AMA, { action: 'submit', sessionId: paidMock.data.sessionId })
  const paidDetail = await call(AMA, { action: 'result-get', sessionId: paidMock.data.sessionId })
  check('a later mock result carries the one before it, for comparison', [paidResult.status, paidDetail.data?.previous?.sessionId, paidDetail.data?.previous?.score, paidDetail.data?.previous?.total], [
    200,
    mock.data.sessionId,
    30,
    available,
  ])
  const paidStats = await call(AMA, { action: 'stats' })
  check('… and weak topics open up', Array.isArray(paidStats.data?.weakTopics), true)
  const subjectCodes = new Set((await rows('select code from subjects')).map((r) => r.code))
  const weak = paidStats.data?.weakTopics ?? []
  check('… each one names its subject, so the app can open practice on that topic', [weak.length > 0, weak.every((t) => subjectCodes.has(t.subjectCode))], [true, true])

  // ---------- account ----------
  console.log('\nAccount')
  const exported = await call(BOLA, { action: 'account-export' })
  if (VERBOSE) console.log('export keys:', Object.keys(exported.data ?? {}))
  check('a learner can download what is held about them', [exported.status, /bola@example\.test/.test(exported.text)], [200, true])
  check('… and nothing about anyone else', /ama@example\.test|chidi@example\.test|admin@example\.test/.test(exported.text), false)
  check('deleting needs the account email typed in', (await call(BOLA, { action: 'account-delete', confirm: 'yes' })).code, 'confirmation_required')
  check('an admin account is not deleted from the app', (await call(ADMIN, { action: 'account-delete', confirm: 'admin@example.test' })).code, 'admin_account')
  const gone = await call(BOLA, { action: 'account-delete', confirm: 'Bola@Example.test' })
  check('a learner can delete their account', [gone.status, await one(`select count(*)::int from auth.users where id = $1`, [BOLA]), await one(`select count(*)::int from profiles where id = $1`, [BOLA])], [200, 0, 0])
  check('… their history goes with it', [
    await one(`select count(*)::int from practice_logs where user_id = $1`, [BOLA]),
    await one(`select count(*)::int from subscriptions where user_id = $1`, [BOLA]),
  ], [0, 0])
  check('… payment records are kept, no longer linked to a person', [(await txOf(ref3))?.status, (await txOf(ref3))?.user_id], ['success', null])
  check('… and the old sign-in no longer works', (await call(BOLA, { action: 'me' })).status, 401)
}

/** The functions are deployed before ops/go-live.sql is run. They must work in between. */
async function beforeGoLive() {
  console.log('\nFunctions deployed, ops/go-live.sql not run yet (the live database as it is today)')
  check('the database is in its old shape', [
    await one(`select count(*)::int from pg_proc where proname in ('pick_question_ids', 'topic_question_counts', 'question_served_as')`),
    await one(`select count(*)::int from pg_tables where tablename = 'theory_attempts'`),
  ], [0, 0])
  const me = await call(AMA, { action: 'me' })
  check('me works', [me.status, me.data?.plan?.code, me.data?.limits?.practiceRemainingToday], [200, 'free', 20])
  const topics = await call(AMA, { action: 'topics', subjectCode: 'ENG' })
  check('topics work', [topics.status, (topics.data?.topics ?? []).length > 0], [200, true])
  const set = await call(AMA, { action: 'practice-start', subjectCode: 'ENG', limit: 5 })
  check('practice starts', [set.status, set.data?.questions?.length], [200, 5])
  const first = set.data.questions[0]
  const marked = await call(AMA, { action: 'practice-check', bankCode: first.bankCode, choice: await rightIndex(first.bankCode), setId: set.data.setId })
  check('practice is marked and logged', [marked.data?.isCorrect, await one(`select count(*)::int from practice_logs where user_id = $1`, [AMA])], [true, 1])
  const theory = await call(AMA, { action: 'theory-start', subjectCode: 'BIO', limit: 5 })
  check('theory practice answers calmly although its table does not exist yet', [theory.status < 500, theory.data?.error?.code ?? null], [true, null])
  const mock = await call(AMA, { action: 'mock-start' })
  check('a mock starts', [mock.status, mock.data?.questions?.length > 0], [200, true])
  const saved = await call(AMA, { action: 'answer', sessionId: mock.data.sessionId, questionId: mock.data.questions[0].sqId, choice: 0 })
  const result = await call(AMA, { action: 'submit', sessionId: mock.data.sessionId })
  check('… and is answered and marked', [saved.status, result.status, result.data?.total], [200, 200, mock.data.questions.length])
  check('progress works', (await call(AMA, { action: 'stats' })).status, 200)
  const oldVault = await call(AMA, { action: 'mistakes' })
  const oldDrill = await call(AMA, { action: 'practice-start', mistakes: true, limit: 5 })
  check('the mistakes list and drill work', [oldVault.status, typeof oldVault.data?.total, oldDrill.status, oldDrill.data?.mode], [200, 'number', 200, 'mistakes'])
  check('nothing the functions asked for was missing in a way they could not handle', cbtProc.log().includes('cbt error'), false)
}

// Each function is deployed as a single file, so the payment code exists in both. The two
// copies must stay the same: a fix made in one and not the other is a payment bug.
function sameInBoth(name) {
  const grab = (file) => {
    const text = read(file)
    const at = text.search(new RegExp(`^(async )?function ${name}\\(`, 'm'))
    if (at === -1) return `missing in ${file}`
    return text.slice(at, text.indexOf('\n}\n', at) + 3)
  }
  return grab('functions/cbt/index.ts') === grab('functions/paystack/index.ts')
}
console.log('Shared payment code')
check('paymentSummary is identical in cbt and paystack', sameInBoth('paymentSummary'), true)
check('activatePaidTransaction is identical in cbt and paystack', sameInBoth('activatePaidTransaction'), true)

let crashed = null
const problems = []
posthog?.logger.info('edge test run started', { suite: 'edge' })
try {
  console.log('Starting the cbt and paystack functions in Deno against a database built from the migrations')
  await boot(false)
  await beforeGoLive()
  problems.push(...backend.problems)
  await shutdown()

  await boot(true)
  await main()
  problems.push(...backend.problems)
} catch (e) {
  crashed = e
}
const lastLog = cbtProc ? cbtProc.log() : ''
await shutdown()
paystackServer.close()
posthog?.logger[crashed || failures.length ? 'error' : 'info']('edge test run finished', {
  suite: 'edge',
  passed,
  failed: failures.length,
  crashed: Boolean(crashed),
})
// Harness runs have no real user: personless event, one throwaway id per run.
posthog?.capture({
  distinctId: crypto.randomUUID(),
  event: 'edge_test_run_completed',
  properties: { passed, failed: failures.length, crashed: Boolean(crashed), $process_person_profile: false },
})
await posthog?.shutdown(3000).catch(() => {})
if (crashed) {
  console.error('\n✗ the test run crashed:', crashed)
  console.error(lastLog.slice(-3000))
  process.exit(1)
}
check('every query the functions sent was understood by the test database', problems, [])
console.log(`\n${passed} passed, ${failures.length} failed`)
if (failures.length) {
  console.log('Failed:\n  - ' + failures.join('\n  - '))
  if (!VERBOSE) console.log('\nFunction log (tail):\n' + lastLog.slice(-3000))
  process.exit(1)
}
process.exit(0)
