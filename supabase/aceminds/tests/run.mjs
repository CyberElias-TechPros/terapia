#!/usr/bin/env node
// ============================================================
// AceMinds SQL tests.
//
// Builds the schema from the migrations in an in-process Postgres (PGlite), loads a
// small bank shaped like the live one, runs the go-live scripts exactly as the owner
// would, and checks what comes out. Then runs the scripts a second time to prove they
// are safe to re-run.
//
//   cd supabase/aceminds/tests && npm install && npm test
// ============================================================
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')

// gen_random_uuid() is built in since Postgres 13; pgcrypto is loaded only because the
// first migration asks for the extension.
const db = new PGlite({ extensions: { pgcrypto } })
let passed = 0
const failures = []

async function run(label, sql) {
  try {
    return await db.exec(sql)
  } catch (e) {
    console.error(`\n✗ SQL failed in ${label}: ${e.message}`)
    if (e.position) {
      const at = Number(e.position)
      console.error('  near: ' + sql.slice(Math.max(0, at - 160), at + 80).replace(/\n/g, '\n        '))
    }
    process.exit(1)
  }
}

async function rows(sql, params = []) {
  return (await db.query(sql, params)).rows
}

async function one(sql, params = []) {
  const r = await rows(sql, params)
  return r[0] ? Object.values(r[0])[0] : undefined
}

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

const q = (bank) =>
  rows(
    `select q.status::text, q.type::text, q.stem, q.explanation, q.year, upper(s.code) as subject, t.name as topic,
            (select string_agg(o.label, '' order by o.label) from question_options o where o.question_id = q.id and o.is_correct) as key,
            (select count(*)::int from question_sources x where x.question_id = q.id) as sources
     from questions q join topics t on t.id = q.topic_id join subjects s on s.id = t.subject_id
     where q.bank_code = $1`,
    [bank],
  ).then((r) => r[0])

// ---------- build ----------
console.log('Building schema from migrations 0001–0005 + seed, then the live-shaped fixture')
await run('shim', fs.readFileSync(path.join(here, 'supabase-shim.sql'), 'utf8'))
for (const f of [
  'migrations/0001_rbac_and_exam_content.sql',
  'migrations/0002_users_and_sessions.sql',
  'migrations/0003_billing.sql',
  'migrations/0004_signup_bootstrap.sql',
  'migrations/0005_attempt_history_and_reports.sql',
  'seed.sql',
]) {
  await run(f, read(f))
}
await run('fixture', fs.readFileSync(path.join(here, 'fixture-live-shape.sql'), 'utf8'))

const before = Number(await one(`select count(*) from questions`))

// ---------- go live, exactly as documented ----------
const goLive = read('ops/go-live.sql')
const parts = [
  'migrations/0006_multi_exam_catalogue.sql',
  'migrations/0007_whole_bank_in_use.sql',
  'ops/bank-repair.sql',
  'ops/publish-all.sql',
]
console.log('\nops/go-live.sql')
check(
  'go-live.sql is the four scripts in order (run tools/build-go-live.mjs after editing one)',
  parts.every((p) => goLive.includes(read(p).trim())),
  true,
)
await run('ops/go-live.sql', goLive)

console.log('\nNothing is lost')
check('no question was deleted', Number(await one(`select count(*) from questions`)), before)
check(
  'every question that is not archived and has text is live',
  await one(
    `select count(*)::int from questions where status <> 'published' and status <> 'archived' and length(btrim(coalesce(stem, ''))) > 0`,
  ),
  0,
)
check(
  'the only question not live is the one with no text anywhere',
  (await rows(`select bank_code from questions where status not in ('published', 'archived') order by 1`)).map((r) => r.bank_code),
  ['fx-stem-gone'],
)

console.log('\nHomes')
check(
  'no topic sits under a subject that no exam offers',
  await one(
    `select count(*)::int from topics t where not exists (select 1 from exam_subjects es where es.subject_id = t.subject_id)`,
  ),
  0,
)
check(
  'leftover subjects are gone',
  (await rows(`select code from subjects where code in ('BFN', 'BI0', 'BUS', 'GEN', 'IRS', 'postutme') order by 1`)).length,
  0,
)
check('BFN303 → University Course Papers', [(await q('fx-ok-2')).subject, (await q('fx-ok-2')).topic], ['UNC', 'BFN303'])
check('BI0301 → BIO301 (zero for O)', [(await q('fx-ok-4')).subject, (await q('fx-ok-4')).topic], ['UNC', 'BIO301'])
check(
  'GST101 stays under General Studies with its course title',
  [(await q('fx-ok-3')).subject, (await q('fx-ok-3')).topic],
  ['GST', 'GST101 — Use of English and Communication Skills'],
)
check('GEN → Mixed course questions', [(await q('fx-ok-8')).subject, (await q('fx-ok-8')).topic], ['UNC', 'Mixed course questions'])
check(
  'course-code topics inside catalogue subjects move too (BIO304, ACC407)',
  (await rows(`select upper(s.code) as c from topics t join subjects s on s.id = t.subject_id where t.code in ('bio304', 'acc407credi')`)).map((r) => r.c),
  ['UNC', 'UNC'],
)
check('WAEC IRS → Islamic Studies', [(await q('fx-ok-6')).subject, (await q('fx-ok-6')).topic], ['ISL', 'WAEC Past Questions'])
check(
  'misfiled topic merges into the existing topic of the same name',
  [(await q('fx-ok-7')).subject, (await q('fx-ok-7')).topic, await one(`select count(*)::int from topics where code = 'com-nigerian-government'`)],
  ['GOV', 'Nigerian Government', 0],
)
check('misfiled topic without a namesake just moves', (await q('fx-live-nokey')).subject, 'AGR')
check('Post-UTME topic names are tidied', (await q('fx-ok-5')).topic, 'Police (NPF)')
check(
  'capitalised syllabus names are tidied',
  (await rows(`select name from topics where code in ('jamb-art-art-terms', 'jamb-isl-part-ii-tawh-d-and-fiqh') order by code`)).map((r) => r.name),
  ['Art Terms', 'Part II: Tawhīd and Fiqh'],
)

console.log('\nText')
const html = await q('fx-html')
check('HTML and scraper buttons are removed from question text', html.stem, 'The formula of water is H2O. It is a:')
check('entities are decoded in explanations', html.explanation, 'Water is a compound & a solvent.')
check(
  'tags are removed from options',
  await one(`select o.content from question_options o join questions q on q.id = o.question_id where q.bank_code = 'fx-html' and o.label = 'A'`),
  'Compound',
)
const wiped = await q('fx-stem-wiped')
check('a wiped question gets its text back from the saved version', [wiped.stem, wiped.status, wiped.type], ['A cheque is drawn on:', 'published', 'mcq'])

check('every question has a bank code', await one(`select count(*)::int from questions where bank_code is null or btrim(bank_code) = ''`), 0)

console.log('\nAnswer keys')
check('"Answer: B" in the explanation', (await q('fx-key-letter')).key, 'B')
check('"The correct answer is (c)"', (await q('fx-key-brackets')).key, 'C')
check('saved import version (0-based index)', (await q('fx-key-snapshot')).key, 'C')
check('saved import version (flagged option)', (await q('fx-key-snapshot-flag')).key, 'A')
check('explanation repeats one option', (await q('fx-key-text')).key, 'B')
check('prose is not mistaken for "option A"', (await q('fx-key-prose')).key, null)
check('several marked answers: the named one is kept', (await q('fx-multi-named')).key, 'C')
check('several marked answers, none named: both stay accepted', [(await q('fx-multi-both')).key, (await q('fx-multi-both')).type], ['AC', 'mcq'])
check(
  'every recovered key is on record',
  await one(`select count(*)::int from question_reviews where note like 'Bank repair: answer key recovered%'`),
  5,
)

console.log('\nHow each question is served')
check('recovered key → objective', (await q('fx-key-letter')).type, 'mcq')
check('no key on file → theory practice, still live', [(await q('fx-key-none')).type, (await q('fx-key-none')).status], ['theory', 'published'])
check('essay question with a guide → theory, live', [(await q('fx-theory-guide')).type, (await q('fx-theory-guide')).status], ['theory', 'published'])
check('essay question without a guide → theory, live', [(await q('fx-theory-noguide')).type, (await q('fx-theory-noguide')).status], ['theory', 'published'])
const oneOpt = await q('fx-one-option')
check('a single option becomes the marking guide', [oneOpt.type, oneOpt.explanation.startsWith('It carries water')], ['theory', true])
check('a question already live without a key is refiled as theory', (await q('fx-live-nokey')).type, 'theory')
check(
  'no live objective question lacks a key or has fewer than 2 options',
  await one(
    `select count(*)::int from questions q where q.status = 'published' and q.type = 'mcq'
       and ((select count(*) from question_options o where o.question_id = q.id) < 2
         or not exists (select 1 from question_options o where o.question_id = q.id and o.is_correct))`,
  ),
  0,
)

console.log('\nCopies')
const a = await q('fx-copy-a')
const b = await q('fx-copy-b')
check('one copy is kept, the other archived', [a.status, b.status], ['archived', 'published'])
check('the kept copy carries both source credits', b.sources, 2)
const live = await q('fx-copy-live')
check('the live copy takes the key and explanation from its draft twin', [live.status, live.type, live.key, live.explanation], ['published', 'mcq', 'B', 'Online.'])
check('the twin is archived with a note', (await q('fx-copy-keyed')).status, 'archived')
check(
  'merge notes say where the copy went',
  (await rows(`select note from question_reviews r join questions q on q.id = r.question_id where q.bank_code = 'fx-copy-keyed' and r.decision = 'reject'`))[0]?.note,
  'Bank repair: exact copy, merged into fx-copy-live',
)
check('same instruction with different options are not copies', [(await q('fx-instr-1')).status, (await q('fx-instr-2')).status], ['published', 'published'])

console.log('\nArchived questions')
check('archived only for being a course paper → back and live', (await q('fx-arch-course')).status, 'published')
check('withdrawn on purpose → stays archived', (await q('fx-arch-withdrawn')).status, 'archived')

console.log('\nExams')
check(
  'every exam is on, with subjects and one active mock paper',
  await rows(
    `select b.code || '/' || t.code as exam, t.available,
            (select count(*)::int from exam_subjects es where es.exam_type_id = t.id) as subjects,
            (select count(*)::int from mock_templates m where m.exam_type_id = t.id and m.active) as papers
     from exam_types t join exam_boards b on b.id = t.board_id order by 1`,
  ),
  [
    { exam: 'JAMB/UTME', available: true, subjects: 25, papers: 1 },
    { exam: 'NECO/SSCE', available: true, subjects: 27, papers: 1 },
    { exam: 'UNI/PUTME', available: true, subjects: 26, papers: 1 },
    { exam: 'UNI/UGRAD', available: true, subjects: 2, papers: 1 },
    { exam: 'WAEC/SSCE', available: true, subjects: 27, papers: 1 },
  ],
)
const split = await rows(`select * from published_question_split() where subject_code in ('BIO', 'UNC') order by 1`)
check(
  'published_question_split() separates objective from theory',
  split.map((r) => [r.subject_code, Number(r.objective_count), Number(r.theory_count)]),
  [
    ['BIO', 2, 3],
    ['UNC', 4, 0],
  ],
)

console.log('\nops/qa-checks.sql PART 1 (must be empty)')
const qa = read('ops/qa-checks.sql').split('-- ==================== PART 2')[0]
const statements = qa.split(/;\s*\n/).map((s) => s.trim()).filter((s) => /^\s*(--.*\n\s*)*(select|with)\b/i.test(s))
let qaRows = 0
for (const s of statements) qaRows += (await rows(s)).length
check(`PART 1 returns no rows (${statements.length} checks)`, qaRows, 0)
await run('qa-checks PART 2 runs', read('ops/qa-checks.sql'))
await run('exam-availability runs', read('ops/exam-availability.sql'))

// ---------- triggers and admin tools ----------
console.log('\nGuards')
await run('users', `
  insert into auth.users (id, email) values
    ('00000000-0000-4000-8000-0000000000a1', 'admin@example.test'),
    ('00000000-0000-4000-8000-0000000000b2', 'student@example.test');
  delete from user_roles;
  insert into user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000a1', 'admin');
`)
await run('retype', `update question_options set is_correct = false where question_id = (select id from questions where bank_code = 'fx-ok-1')`)
check('removing the key from a live question refiles it as theory at once', (await q('fx-ok-1')).type, 'theory')
await run('retype back', `update question_options set is_correct = true where label = 'A' and question_id = (select id from questions where bank_code = 'fx-ok-1')`)
check('marking a key makes it objective again', (await q('fx-ok-1')).type, 'mcq')
let refused = false
try {
  await db.exec(`update questions set status = 'published' where bank_code = 'fx-stem-gone'`)
} catch {
  refused = true
}
check('a question with no text cannot be published', refused, true)

await run('sessions', `
  insert into exam_sessions (user_id, mode, expires_at) values ('00000000-0000-4000-8000-0000000000b2', 'mock', now() + interval '1 hour');
`)
let second = false
try {
  await db.exec(`insert into exam_sessions (user_id, mode, expires_at) values ('00000000-0000-4000-8000-0000000000b2', 'mock', now() + interval '1 hour')`)
} catch {
  second = true
}
check('a learner cannot have two running mocks', second, true)

console.log('\nAdmin tools')
await db.exec(`select set_config('test.uid', '00000000-0000-4000-8000-0000000000b2', false)`)
let denied = false
try {
  await db.query(`select admin_bank_summary()`)
} catch {
  denied = true
}
check('students cannot call the admin tools', denied, true)

await db.exec(`select set_config('test.uid', '00000000-0000-4000-8000-0000000000a1', false)`)
const summary = await one(`select admin_bank_summary()`)
check(
  'bank summary counts the fix queues',
  [summary.needs_key, summary.no_guide, summary.no_text],
  [
    Number(await one(`select count(*) from admin_question_queue('needs_key', null, 100, 0)`)),
    Number(await one(`select count(*) from admin_question_queue('no_guide', null, 100, 0)`)),
    1,
  ],
)
const queue = await rows(`select bank_code, total from admin_question_queue('needs_key', 'COM', 20, 0) order by bank_code`)
check('the "needs an answer" queue lists unkeyed objective questions', queue.map((r) => r.bank_code), ['fx-key-none', 'fx-key-prose'])
const keyId = await one(`select id from questions where bank_code = 'fx-key-none'`)
await db.query(`select admin_set_answer_key($1, 'C')`, [keyId])
const fixed = await q('fx-key-none')
check('one tap sets the key and files the question as objective', [fixed.key, fixed.type, fixed.status], ['C', 'mcq', 'published'])
check(
  'the save writes a version snapshot and an audit row',
  [
    await one(`select count(*)::int from question_versions where question_id = $1`, [keyId]),
    await one(`select count(*)::int from audit_logs where entity = 'question' and entity_id = $1`, [String(keyId)]),
  ],
  [1, 1],
)
const noText = await one(`select id from questions where bank_code = 'fx-stem-gone'`)
await db.query(`select admin_save_question($1, 'Is trade an economic activity?', 'Yes, it is.', '[]'::jsonb, 'A', true)`, [noText])
check('writing the missing text in Admin puts the last question live', [(await q('fx-stem-gone')).status, (await q('fx-stem-gone')).type], ['published', 'mcq'])
await db.exec(`select set_config('test.uid', '', false)`)

// ---------- safe to run again ----------
console.log('\nRunning ops/go-live.sql a second time')
const snapshot = async () =>
  JSON.stringify(
    await rows(
      `select q.bank_code, q.status::text, q.type::text, q.stem, q.explanation, t.name as topic, s.code as subject,
              (select string_agg(o.label || ':' || o.is_correct, ',' order by o.label) from question_options o where o.question_id = q.id) as opts,
              (select count(*)::int from question_sources x where x.question_id = q.id) as sources
       from questions q join topics t on t.id = q.topic_id join subjects s on s.id = t.subject_id order by q.bank_code`,
    ),
  )
const first = await snapshot()
const reviews = Number(await one(`select count(*) from question_reviews`))
await run('ops/go-live.sql (2nd run)', goLive)
check('a second run changes no question', (await snapshot()) === first, true)
check('a second run writes no new review notes', Number(await one(`select count(*) from question_reviews`)), reviews)

console.log(`\n${passed} passed, ${failures.length} failed`)
if (failures.length) {
  console.log('Failed:\n  - ' + failures.join('\n  - '))
  process.exit(1)
}
