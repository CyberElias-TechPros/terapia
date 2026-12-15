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
import { randomUUID } from 'node:crypto'
import { posthog } from './posthog.mjs' // PostHog exception autocapture (uncaught exceptions and unhandled rejections)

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
posthog?.logger.info('sql test run started', { suite: 'sql' })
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
  'migrations/0008_server_side_picking.sql',
  'migrations/0009_answer_key_tools.sql',
  'migrations/0010_schema_catch_up.sql',
  'migrations/0011_question_pictures.sql',
  'migrations/0012_public_topic_counts.sql',
  'ops/bank-repair.sql',
  'ops/publish-all.sql',
]
console.log('\nops/go-live.sql')
check(
  'go-live.sql is its parts in order (run tools/build-go-live.mjs after editing one)',
  parts.every((p) => goLive.includes(read(p).trim())),
  true,
)
await run('ops/go-live.sql', goLive)

console.log('\nSchema the functions rely on')
const hasColumn = async (table, column) =>
  Number(await one(`select count(*) from information_schema.columns where table_schema = 'public' and table_name = $1 and column_name = $2`, [table, column])) === 1
check(
  'practice answers can record the option chosen and their set (0010)',
  [await hasColumn('practice_logs', 'selected_label'), await hasColumn('practice_logs', 'set_id')],
  [true, true],
)
check('pictures have an order (0011)', await hasColumn('question_assets', 'position'), true)
check(
  'the picture bucket is public, takes images up to 1 MB, and only admins may write to it (0011)',
  [
    await rows(`select public, file_size_limit::int as max, allowed_mime_types as types from storage.buckets where id = 'question-pictures'`),
    (await rows(`select policyname, cmd, qual is null or qual like '%is_admin()%' as q, with_check is null or with_check like '%is_admin()%' as c from pg_policies where schemaname = 'storage' and tablename = 'objects' order by 1`)).map((r) => `${r.policyname} ${r.cmd} ${r.q && r.c}`),
  ],
  [
    [{ public: true, max: 1048576, types: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] }],
    ['question_pictures_admin_delete DELETE true', 'question_pictures_admin_insert INSERT true', 'question_pictures_admin_select SELECT true', 'question_pictures_admin_update UPDATE true'],
  ],
)
check(
  'only the service role may list pictures (0011)',
  await rows(
    `select r.rolname from pg_roles r where r.rolname in ('anon', 'authenticated', 'service_role')
       and has_function_privilege(r.rolname, 'public.question_pictures(text[])', 'execute') order by 1`,
  ).then((x) => x.map((y) => y.rolname)),
  ['service_role'],
)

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
  10,
)

console.log('\nQuestions that arrived with no answer options')
const opts = (bank) =>
  rows(
    `select o.label, o.content from question_options o join questions q on q.id = o.question_id where q.bank_code = $1 order by o.position`,
    [bank],
  ).then((r) => r.map((o) => `${o.label}:${o.content}`).join(' | '))
const inl = await q('fx-inline-brackets')
check('options written inside the text become the option list', await opts('fx-inline-brackets'), 'A:Lagos | B:Abuja | C:Kano | D:Jos')
check('… the text keeps only the question', inl.stem, 'Which of these is the capital of Nigeria?')
check('… and the explanation then supplies the key', [inl.key, inl.type, inl.status], ['B', 'mcq', 'published'])
const lines = await q('fx-inline-lines')
check('options on their own lines, answer at the end of the text', [lines.stem, await opts('fx-inline-lines'), lines.key, lines.type], [
  'The SI unit of force is the',
  'A:Joule | B:Newton | C:Watt | D:Pascal',
  'B',
  'mcq',
])
const nokey = await q('fx-inline-nokey')
check('options in the text but no answer anywhere → options shown, self-marked', [await opts('fx-inline-nokey'), nokey.key, nokey.type, nokey.status], [
  'A:Green | B:Red | C:Orange | D:Purple',
  null,
  'theory',
  'published',
])
const essay = await q('fx-inline-essay')
check('an essay question with parts (a) (b) (c) is left alone', [essay.stem.includes('(b) State two examples'), await opts('fx-inline-essay'), essay.type], [true, '', 'theory'])
const savedOpts = await q('fx-saved-options')
check('options and key restored from the saved import version', [await opts('fx-saved-options'), savedOpts.key, savedOpts.type], [
  'A:Oxygen | B:Carbon dioxide | C:Nitrogen | D:Helium',
  'B',
  'mcq',
])
check('options saved as a plain list, key as an index', [await opts('fx-saved-list'), (await q('fx-saved-list')).key], ['A:Nucleus | B:Mitochondrion | C:Ribosome', 'B'])
const stemAns = await q('fx-stem-answer')
check('"Answer: C" at the end of the text is used as the key and removed from view', [stemAns.stem, stemAns.key, stemAns.type], [
  'Which of these is a noble gas?',
  'C',
  'mcq',
])
const prose = await q('fx-stem-prose')
check('"… the answer is a" is prose, not a key', [prose.stem, prose.key], ['Which option is right if the answer is a', null])
check(
  'every recovered option list and key is noted on the question',
  await one(
    `select count(distinct q.bank_code)::int from question_reviews r join questions q on q.id = r.question_id
     where q.bank_code in ('fx-inline-brackets', 'fx-inline-lines', 'fx-inline-nokey', 'fx-saved-options', 'fx-saved-list', 'fx-stem-answer')
       and r.note like 'Bank repair:%'`,
  ),
  6,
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
    ['BIO', 7, 8],
    ['UNC', 5, 0],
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

console.log('\nops/launch-check.sql (one result grid for the SQL Editor)')
const launchSql = read('ops/launch-check.sql')
const launchRows = await rows(launchSql)
console.log(launchRows.map((r) => `      ${r.verdict.padEnd(4)} ${String(r.found).padStart(3)}  ${r.item}  ${r.details}`).join('\n'))
check('launch-check is a single query', launchSql.replace(/--.*$/gm, '').split(';').filter((p) => p.trim()).length, 1)
check('launch-check: nothing to fix on a repaired bank', launchRows.filter((r) => r.verdict === 'FIX').map((r) => r.item), [])
await run('launch-check: break two things', `
  begin;
  update subjects set code = lower(code) where code = 'BIO';
  create table launch_probe (id int);
`)
const launchBroken = await rows(launchSql)
await run('launch-check: undo', 'rollback;')
check(
  'launch-check flags a lower-case subject code and a table without row-level security',
  launchBroken.filter((r) => r.verdict === 'FIX').map((r) => [r.item.split(' ')[0], Number(r.found), r.details]),
  [
    ['QA-9', 1, 'bio'],
    ['SEC-1', 1, 'launch_probe'],
  ],
)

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

console.log('\nAnswers for questions that have none (migration 0009)')
const hinted = await rows(
  `select bank_code, hint_label, hint_reason from admin_question_queue('needs_key', 'BIO', 50, 0) order by bank_code`,
)
const hintOf = (code) => hinted.find((r) => r.bank_code === code) ?? {}
check('the queue suggests the option the notes mention', [hintOf('fx-hint-notes').hint_label, hintOf('fx-hint-notes').hint_reason], [
  'B',
  'The notes on file mention only this option',
])
check('the queue suggests the answer of a marked copy elsewhere in the bank', [hintOf('fx-hint-twin').hint_label, hintOf('fx-hint-twin').hint_reason], [
  'B',
  'A copy of this question elsewhere in the bank is marked with this answer',
])
check('no suggestion where nothing on file points at an option', hintOf('fx-inline-nokey').hint_label ?? null, null)
check('a suggestion is never applied by itself', [(await q('fx-hint-notes')).key, (await q('fx-hint-twin')).key], [null, null])

const bulk = await one(`select admin_set_answer_keys($1::jsonb)`, [
  JSON.stringify([
    { bank_code: 'fx-hint-notes', label: 'B' },
    { bank_code: 'fx-inline-nokey', label: 'b' },
    { bank_code: 'fx-key-letter', label: 'B' }, // already B
    { bank_code: 'fx-key-letter', label: 'A' }, // has a different answer: not overwritten
    { bank_code: 'fx-key-prose', label: 'Z' }, // no such option
    { bank_code: 'no-such-code', label: 'A' },
  ]),
])
check('answers in bulk: applied, unchanged and skipped are counted', [bulk.applied, bulk.unchanged, bulk.skipped.length], [2, 1, 3])
check('… each skipped row says why', bulk.skipped.map((r) => r.reason), [
  'already has answer B — change it in the question editor',
  'this question has no option "Z"',
  'no question with this code',
])
check('… the answers are set and the questions become objective', [
  (await q('fx-hint-notes')).key,
  (await q('fx-hint-notes')).type,
  (await q('fx-inline-nokey')).key,
  (await q('fx-inline-nokey')).type,
  (await q('fx-key-letter')).key,
], ['B', 'mcq', 'B', 'mcq', 'B'])

const bareId = await one(`select id from questions where bank_code = 'fx-theory-noguide'`)
await db.query(`select admin_set_options($1, array['Thick cuticle', ' Broad leaves ', '', 'Shallow roots only'], 1)`, [bareId])
const bare = await q('fx-theory-noguide')
check('a question with no options can be given options and an answer', [await opts('fx-theory-noguide'), bare.key, bare.type, bare.status], [
  'A:Thick cuticle | B:Broad leaves | C:Shallow roots only',
  'A',
  'mcq',
  'published',
])
let optionsRefused = false
try {
  await db.query(`select admin_set_options($1, array['x', 'y'], 1)`, [await one(`select id from questions where bank_code = 'fx-key-letter'`)])
} catch {
  optionsRefused = true
}
check('… but a question that already has options is not overwritten this way', optionsRefused, true)

console.log('\nPicking questions inside the database (migration 0008)')
const bioId = await one(`select id from subjects where code = 'BIO'`)
const liveBio = async (theory) =>
  (
    await rows(
      `select q.id from questions q join topics t on t.id = q.topic_id
       where t.subject_id = $1 and q.status = 'published' and (q.type = 'theory') = $2 order by q.id`,
      [bioId, theory],
    )
  ).map((r) => r.id)
const objectiveIds = await liveBio(false)
const theoryIds = await liveBio(true)
const pick = async (theory, limit, exclude = []) =>
  (await rows(`select id from pick_question_ids($1, null, $2, $3, $4::uuid[])`, [bioId, theory, limit, exclude])).map((r) => r.id).sort()
check('picks every live objective question of the subject when asked for more than there are', await pick(false, 500), objectiveIds)
check('theory picks are the theory questions only', await pick(true, 500), theoryIds)
check('the limit is respected', (await pick(false, 2)).length, 2)
check('excluded questions are not picked', await pick(false, 500, objectiveIds.slice(0, 2)), objectiveIds.slice(2))
const oneTopic = await one(`select topic_id from questions where id = $1`, [objectiveIds[0]])
check(
  'a topic scope stays inside the topic',
  await one(
    `select bool_and(q.topic_id = $1) from pick_question_ids(null, $1, false, 500, '{}') p join questions q on q.id = p.id`,
    [oneTopic],
  ),
  true,
)
check(
  'never picks a question that is not live',
  await one(`select count(*)::int from pick_question_ids(null, null, false, 500, '{}') p join questions q on q.id = p.id where q.status <> 'published'`),
  0,
)
const counted = await rows(`select sum(objective_count)::int as o, sum(theory_count)::int as t from topic_question_counts($1)`, [bioId])
check('topic counts add up to the subject', [counted[0].o, counted[0].t], [objectiveIds.length, theoryIds.length])
let pickDenied = false
await db.exec(`set role authenticated`)
try {
  await db.query(`select * from pick_question_ids(null, null, false, 5, '{}')`)
} catch {
  pickDenied = true
}
await db.exec(`reset role`)
check('students cannot call the picker directly', pickDenied, true)

await db.exec(`select set_config('test.uid', '', false)`)

// ---------- the essay questions fix ----------
console.log('\nops/fixes/2026-12-14-essay-questions.sql')
const essayFix = read('ops/fixes/2026-12-14-essay-questions.sql')
const essayCodes = [...new Set(essayFix.match(/'waec-[a-z]+-na-\d+-\d+'/g).map((c) => c.slice(1, -1)))]
check('the fix names 28 questions', essayCodes.length, 28)
let essayStopped = ''
try {
  await db.exec(essayFix)
} catch (e) {
  essayStopped = e.message
}
check('it stops and changes nothing when a question is missing', essayStopped, 'Expected 28 questions, found 0. Nothing was changed.')
// Stand-ins shaped like the live rows: an essay whose parts were filed as options.
for (const code of essayCodes) {
  await db.query(
    `with n as (
       insert into questions (bank_code, topic_id, type, status, stem, explanation)
       select $1, topic_id, 'theory', 'published', 'State one reason each why cathode rays:', 'Answer not recorded — see source.'
       from questions where bank_code = 'fx-ok-1'
       returning id
     )
     insert into question_options (question_id, label, content, position, is_correct)
     select n.id, l.label, l.content, l.position, false
     from n cross join (values ('A', 'are not electromagnetic waves;', 1), ('B', 'cast sharp shadows;', 2), ('C', 'can rotate a wheel', 3)) as l (label, content, position)`,
    [code],
  )
}
await run('essay fix', essayFix)
const essayAfter = await rows(
  `select q.status::text, q.type::text, count(*)::int as n,
          sum((select count(*) from question_options o where o.question_id = q.id))::int as options,
          count(*) filter (where q.explanation ~* 'not recorded')::int as placeholders
   from questions q where q.bank_code like 'waec-%-na-%' group by 1, 2 order by 1`,
)
check('15 essays keep their place with a guide and no options; 13 are withdrawn', essayAfter, [
  { status: 'archived', type: 'theory', n: 13, options: 39, placeholders: 13 },
  { status: 'published', type: 'theory', n: 15, options: 0, placeholders: 0 },
])
const cathode = await q('waec-phy-na-1132-7')
check('the question text is whole again', cathode.stem.includes('(iii) can rotate a light paddle wheel'), true)
const essayGrid = await rows(essayFix.slice(essayFix.indexOf('-- ---------- result (read-only)')))
check(
  'the result grid lists the 28 and then the counts',
  [essayGrid.filter((x) => x.result.startsWith('LIVE as theory')).length, essayGrid.filter((x) => x.result.startsWith('WITHDRAWN')).length, essayGrid.filter((x) => x.what.startsWith('COUNT')).length],
  [15, 13, 7],
)
const essayReviews = Number(await one(`select count(*) from question_reviews`))
const essayVersions = Number(await one(`select count(*) from question_versions`))
await run('essay fix (2nd run)', essayFix)
check('running the fix again adds nothing', [Number(await one(`select count(*) from question_reviews`)), Number(await one(`select count(*) from question_versions`))], [essayReviews, essayVersions])

// ---------- import leftovers ----------
console.log('\nops/fixes/2026-12-14-lock-import-leftovers.sql')
await run('leftovers', `
  create table pdf_texts (id int primary key, body text);
  create table aloc_debug (msg text);
  insert into pdf_texts values (1, 'x');
  grant all on pdf_texts, aloc_debug to anon, authenticated;
  create function pdf_stage_tick() returns int language sql security definer as 'select 1';
  create function waec_tick(n int) returns int language sql as 'select n';
  create function try_re(t text) returns boolean language sql as 'select true';
  create schema cron;
  create table cron.job (jobid int, jobname text, schedule text, active boolean, command text);
  insert into cron.job values (7, 'waec-pull', '* * * * *', true, 'select waec_tick(5)');
`)
const leftBefore = await rows(launchSql)
check(
  'launch-check sees the open tables and the callable import functions',
  leftBefore.filter((r) => r.verdict !== 'OK' && /^SEC-(1|5|6)/.test(r.item)).map((r) => [r.item.slice(0, 5), r.verdict, r.details]),
  [
    ['SEC-1', 'FIX', 'aloc_debug, pdf_texts'],
    ['SEC-5', 'FIX', 'pdf_stage_tick'],
    ['SEC-6', 'FIX', 'pdf_stage_tick'],
    ['SEC-6', 'LOOK', 'try_re, waec_tick'],
  ],
)
const lockSql = read('ops/fixes/2026-12-14-lock-import-leftovers.sql')
await run('lock leftovers', lockSql)
const lockGrid = await rows(lockSql.slice(lockSql.indexOf('-- ---------- result (read-only)')))
check('after the fix nothing is left open, and the scheduled job is shown', lockGrid.map((r) => [r.found === null ? null : Number(r.found), r.details]), [
  [0, ''],
  [0, ''],
  [0, ''],
  [null, 'waec-pull [* * * * *]: select waec_tick(5)'],
])
check('launch-check agrees', (await rows(launchSql)).filter((r) => r.verdict !== 'OK' && /^SEC-(1|5|6)/.test(r.item)).length, 0)
let anonRead = 'allowed'
await db.exec(`set role anon`)
try {
  if ((await rows(`select * from pdf_texts`)).length === 0) anonRead = 'no rows'
} catch {
  anonRead = 'refused'
}
let anonCall = 'allowed'
try {
  await rows(`select waec_tick(1)`)
} catch {
  anonCall = 'refused'
}
await db.exec(`reset role`)
check('a visitor can no longer read the table or call the function', [anonRead, anonCall], ['no rows', 'refused'])
await run('lock leftovers (2nd run)', lockSql)
await run('leftovers away', `
  drop schema cron cascade; drop function pdf_stage_tick(); drop function waec_tick(int); drop function try_re(text);
  drop table pdf_texts; drop table aloc_debug;
`)

// ---------- WAEC theory papers: the examiner's report ----------
console.log('\nops/bank-repair.sql on WAEC theory papers as the scraper left them')
const U60 = '_'.repeat(60)
const essayRows = [
  ['waec-his-na-9001-1', 'State any five reasons for the Amalgamation of Nigeria in 1914. Observation This was a popular question and was widely attempted by the candidates&rsquo;. Generally, candidates were expected to mention the following points: (i) The amalgamation of 1914 was done to harmonize the economy of the two protectorates. (ii) It was also done to ensure a smooth colonial administr', 'Answer not recorded — see source.'],
  ['waec-agr-na-9002-1', `(a) Name four breeds of rabbits. (b) Give two reasons why oestrus detection is important in farm animals. [2 marks] ${U60} OBSERVATION`, 'Answer not recorded — see source.'],
  ['waec-mth-na-9003-1', 'Observation The Chief Examiner reported that majority of the candidates&rsquo; who attempted this question handled it poorly. Copyright (c) 2018. The West African Examinations Council. All rights reserved.', 'Answer not recorded — see source.'],
  ['waec-com-na-9004-1', 'State five functions of a development bank. observation The functions were not known by many candidates.', 'Answer not recorded — see source.'],
  ['waec-chm-na-9005-1', 'C is a mixture of two salts. Record your observations and identify any gas(es) evolved. State the conclusion you draw from each test.', 'Answer not recorded — see source.'],
  ['waec-mth-na-9006-1', 'How many of the cars had only one fault? Observation Copyright (c) 2018. The West African Examinations Council. All rights reserved. Powered by Sidmach Technologies (Nigeria) Limited.', 'Answer not recorded — see source.'],
  ['waec-lit-na-9007-1', 'How does the poet&rsquo;s na&iuml;ve speaker see &ldquo;Agbor Dancer&rdquo;? [Take &pi; = 22&frasl;7 and x&sup2; &#8804; 4 &amp; y &unknown; z]', 'Points: the poet&#x2019;s yearning.'],
  ['nou-gst-9008', '_________ refers to presenting logically connected points that lead to a conclusion', 'Expected answer: Argument'],
  ['nouexam-bio-9009', 'Explain what is meant by competitive inhibition of an enzyme.', 'NOUN exam question — answer not recorded; see source paper.'],
  ['waec-com-na-9010-1', `Write short notes on the following types of retail outlets; (a) supermarket; (b) mobile shops; (c) hawking. ${U60} observation Not Available .`, 'Answer not recorded — see source.'],
  ['waec-mth-na-9011-1', 'Simplify the expression given. The Chief Examiner reported that this question was popular among the candidates, who did well but had a little problem in part (b), where few simplified fully.', 'Answer not recorded — see source.'],
  ['waec-com-na-9012-1', 'State five reasons commerce is important to the economy of a nation. Comments Many candidates did not attempt the first part, and those who did only listed the points without any explanation.', 'Answer not recorded — see source.'],
  ['waec-eng-na-9013-1', 'Write a letter to the editor in which you comment on the rising cost of food. Comments from readers should be invited.', 'Answer not recorded — see source.'],
]
for (const [code, stem, guide] of essayRows) {
  await db.query(
    `insert into questions (bank_code, topic_id, type, status, stem, explanation)
     select $1, topic_id, 'theory', 'published', $2, $3 from questions where bank_code = 'fx-ok-1'`,
    [code, stem, guide],
  )
}
await run('bank-repair on essay papers', read('ops/bank-repair.sql'))
const essayOf = async (code) => {
  const r = await q(code)
  return [r.status, r.stem, r.explanation, await opts(code)]
}
check('the report leaves the question and becomes the marking guide', await essayOf('waec-his-na-9001-1'), [
  'published',
  'State any five reasons for the Amalgamation of Nigeria in 1914.',
  "From the WAEC Chief Examiner's report:\nThis was a popular question and was widely attempted by the candidates’. Generally, candidates were expected to mention the following points: (i) The amalgamation of 1914 was done to harmonize the economy of the two protectorates. (ii) It was also done to ensure a smooth colonial administr …",
  '',
])
check('a line of underscores and a bare heading are cut off; no guide is claimed', await essayOf('waec-agr-na-9002-1'), [
  'published',
  '(a) Name four breeds of rabbits. (b) Give two reasons why oestrus detection is important in farm animals. [2 marks]',
  '',
  '',
])
check('a row that is only the report is withdrawn', [(await q('waec-mth-na-9003-1')).status, await one(`select r.decision from question_reviews r join questions x on x.id = r.question_id where x.bank_code = 'waec-mth-na-9003-1'`)], ['archived', 'reject'])
check('a short remark is dropped, not passed off as a guide', await essayOf('waec-com-na-9004-1'), ['published', 'State five functions of a development bank.', '', ''])
check('"Record your observations and …" is a question, left whole', await essayOf('waec-chm-na-9005-1'), [
  'published',
  'C is a mixture of two salts. Record your observations and identify any gas(es) evolved. State the conclusion you draw from each test.',
  '',
  '',
])
check('a report that is only the copyright line leaves no guide', await essayOf('waec-mth-na-9006-1'), ['published', 'How many of the cars had only one fault?', '', ''])
check('entities become characters; an unknown one is left alone', await essayOf('waec-lit-na-9007-1'), [
  'published',
  'How does the poet’s naïve speaker see “Agbor Dancer”? [Take π = 22/7 and x² ≤ 4 & y &unknown; z]',
  'Points: the poet’s yearning.',
  '',
])
check('a fill-in-the-blank from another source is untouched', await essayOf('nou-gst-9008'), [
  'published',
  '_________ refers to presenting logically connected points that lead to a conclusion',
  'Expected answer: Argument',
  '',
])
check('the other "answer not recorded" sentence is emptied too', (await q('nouexam-bio-9009')).explanation, '')
check('parts (a) (b) (c) of an essay are not turned into options', await essayOf('waec-com-na-9010-1'), [
  'published',
  'Write short notes on the following types of retail outlets; (a) supermarket; (b) mobile shops; (c) hawking.',
  '',
  '',
])
check('"The Chief Examiner reported …" without a heading is cut off as well', await essayOf('waec-mth-na-9011-1'), [
  'published',
  'Simplify the expression given.',
  "From the WAEC Chief Examiner's report:\nThe Chief Examiner reported that this question was popular among the candidates, who did well but had a little problem in part (b), where few simplified fully.",
  '',
])
check('a "Comments" heading is the examiner\'s report too', await essayOf('waec-com-na-9012-1'), [
  'published',
  'State five reasons commerce is important to the economy of a nation.',
  "From the WAEC Chief Examiner's report:\nMany candidates did not attempt the first part, and those who did only listed the points without any explanation.",
  '',
])
check('"Comments from readers …" inside a question is left whole', (await q('waec-eng-na-9013-1')).stem, 'Write a letter to the editor in which you comment on the rising cost of food. Comments from readers should be invited.')
const launchAfterEssays = await rows(launchSql)
check(
  'launch-check: no placeholder guide and no report left in a question',
  launchAfterEssays.filter((r) => /^QA-1[67]/.test(r.item)).map((r) => [r.item.split(' ')[0], Number(r.found)]),
  [['QA-16', 0], ['QA-17', 0]],
)

// ---------- questions that need a picture ----------
console.log('\nops/needs-a-picture.sql')
const picSql = read('ops/needs-a-picture.sql')
const picRows = [
  ['pic-theory-diagram', 'Study the diagram below and use it to answer the questions. (i) Name the parts labelled I to VI.'],
  ['pic-theory-specimen', 'Identify specimens I, J and K. State two uses of each of specimens I and J.'],
  ['pic-theory-draws', 'With the aid of a diagram, explain three types of industrial occupation, giving two examples for each.'],
  ['pic-theory-venn', 'In a test on 40 cars, 60% passed. Draw a Venn diagram to illustrate this information. How many cars had only one fault?'],
  ['pic-theory-fos', "'The fair breeze blew, the white foam flew.' The dominant figure of speech in the above passage is to be named and explained."],
  ['pic-theory-passage', 'Explain the word anguish as used in the passage.'],
]
for (const [code, stem] of picRows) {
  await db.query(
    `insert into questions (bank_code, topic_id, type, status, stem, explanation)
     select $1, topic_id, 'theory', 'published', $2, 'A guide.' from questions where bank_code = 'fx-ok-1'`,
    [code, stem],
  )
}
await run('objective stand-ins', `
  with n as (
    insert into questions (bank_code, topic_id, type, status, stem, explanation)
    select v.code, q.topic_id, 'mcq', 'published', v.stem, ''
    from questions q
    cross join (values
      ('pic-obj-diagram', 'Find the value of the angle marked x in the diagram above'),
      ('pic-obj-table-typed', 'Use the information in the table to answer the question below. Output 0 10 20 30 40 Total cost 100 200 300 380 440. The fixed cost of production is'),
      ('pic-obj-mirror', 'Which of the following is true of the image formed by a plane mirror? Choose one.'),
      ('pic-obj-table-n', 'Use Table 3 to answer this question. Which of the cells in Table 3 contains numeric data with the least value?'),
      ('pic-obj-above', 'The reaction above illustrated is'),
      ('pic-obj-periodic', 'Which element in the periodic table has the highest electronegativity? The temperature above which a gas cannot be liquefied is not asked.')
    ) as v (code, stem)
    where q.bank_code = 'fx-ok-1'
    returning id
  )
  insert into question_options (question_id, label, content, position, is_correct)
  select n.id, l.label, l.content, l.position, l.label = 'A'
  from n cross join (values ('A', 'first', 1), ('B', 'second', 2), ('C', 'third', 3)) as l (label, content, position);
`)
const fixtureLive = Number(await one(`select count(*) from questions where status = 'published' and bank_code not like 'pic-%'`))
await run('needs-a-picture', picSql)
check(
  'questions that point at a picture, a specimen or a missing passage are withdrawn; the rest stay',
  (await rows(`select bank_code, status::text from questions where bank_code like 'pic-%' order by 1`)).map((r) => r.bank_code + ' ' + r.status),
  [
    'pic-obj-above archived',
    'pic-obj-diagram archived',
    'pic-obj-mirror published',
    'pic-obj-periodic published',
    'pic-obj-table-n archived',
    'pic-obj-table-typed published',
    'pic-theory-diagram archived',
    'pic-theory-draws published',
    'pic-theory-fos published',
    'pic-theory-passage archived',
    'pic-theory-specimen archived',
    'pic-theory-venn published',
  ],
)
check('no fixture question is caught by mistake', Number(await one(`select count(*) from questions where status = 'published' and bank_code not like 'pic-%'`)), fixtureLive)
const picGrid = await rows(picSql.slice(picSql.indexOf('-- ---------- result (read-only)')))
check(
  'the result says what was withdrawn and why',
  picGrid.filter((r) => r.what.startsWith('WITHDRAWN')).map((r) => r.what + ': ' + r.result),
  [
    'WITHDRAWN objective — needs a diagram or picture: 2',
    'WITHDRAWN objective — needs a graph, chart or table: 1',
    'WITHDRAWN theory — needs a diagram or picture: 1',
    'WITHDRAWN theory — needs a passage: 1',
    'WITHDRAWN theory — needs a specimen: 1',
  ],
)
const picReviews = Number(await one(`select count(*) from question_reviews`))
await run('needs-a-picture (2nd run)', picSql)
check('running it again adds nothing', Number(await one(`select count(*) from question_reviews`)), picReviews)

// A question ruled an essay keeps its text when the repair runs again: put the choices of
// one back into its text, as an essay with parts would look, and mark it.
await run('essay ruling', `
  update questions set stem = stem || ' (a) Lagos (b) Abuja (c) Kano (d) Jos' where bank_code = 'fx-inline-brackets';
  delete from question_options where question_id = (select id from questions where bank_code = 'fx-inline-brackets');
  insert into question_reviews (question_id, decision, note)
  select id, 'approve', 'Essay question: test ruling' from questions where bank_code = 'fx-inline-brackets';
`)

// ---------- topic clean-up ----------
console.log('\nops/topic-cleanup.sql')
const topicSql = read('ops/topic-cleanup.sql')
await run('look-alike topics', `
  insert into topics (code, subject_id, name)
  select v.code, s.id, v.name from subjects s
  cross join (values
    ('tc-keep', 'Lexis & Structure Test'),
    ('tc-gone', 'LEXIS AND  STRUCTURE TEST.'),
    ('tc-near', 'Lexis and Structures Tests'),
    ('${'x'.repeat(64)}', 'A topic whose code was cut'),
    ('zz', 'Short code topic'),
    ('tc-spaces', '  Spaced   out  name ')
  ) as v (code, name)
  where s.code = 'ENG';
  insert into questions (bank_code, topic_id, type, status, stem, explanation)
  select v.code, t.id, 'theory', v.status::content_status, 'Topic clean-up question ' || v.code, 'A guide.'
  from (values ('tc-q1', 'tc-keep', 'published'), ('tc-q2', 'tc-keep', 'published'), ('tc-q3', 'tc-gone', 'published'), ('tc-q4', 'tc-gone', 'archived'), ('tc-q5', 'tc-near', 'published')) as v (code, topic, status)
  join topics t on t.code = v.topic;
  insert into practice_logs (user_id, question_id, topic_id, subject_id, is_correct)
  select (select id from auth.users limit 1), q.id, q.topic_id, t.subject_id, true
  from questions q join topics t on t.id = q.topic_id where q.bank_code = 'tc-q3';
`)
const beforeTopics = Number(await one(`select count(*) from questions`))
const topicReport = async () => {
  const results = await db.exec(topicSql)
  return results.find((r) => r.fields?.some((f) => f.name === 'what'))?.rows ?? []
}
const topicGrid = await topicReport()
check(
  'two topics with the same name in a subject become one; the one with more live questions is kept',
  (await rows(`select code from topics where code like 'tc-%' order by 1`)).map((r) => r.code),
  ['tc-keep', 'tc-near', 'tc-spaces'],
)
check(
  '… its questions move over, whatever their status, and none is lost or changed',
  [
    (await rows(`select q.bank_code || ' ' || q.status::text as x from questions q join topics t on t.id = q.topic_id where t.code = 'tc-keep' order by 1`)).map((r) => r.x),
    Number(await one(`select count(*) from questions`)),
  ],
  [['tc-q1 published', 'tc-q2 published', 'tc-q3 published', 'tc-q4 archived'], beforeTopics],
)
check(
  "… and a learner's history follows the question",
  await one(`select t.code from practice_logs l join topics t on t.id = l.topic_id join questions q on q.id = l.question_id where q.bank_code = 'tc-q3'`),
  'tc-keep',
)
check('a look-alike that differs by a plural is reported, not merged', topicGrid.filter((r) => r.what === 'possible duplicate' && /Lexis/.test(r.topic + r.detail)).length, 1)
check(
  'the merge, the cut code and the short code are in the report',
  ['merged', 'code cut short', 'short code'].map((w) => topicGrid.some((r) => r.what === w && (w !== 'merged' || /1 question moved|2 questions moved/.test(r.detail)))),
  [true, true, true],
)
check('stray spaces in a name are removed', await one(`select name from topics where code = 'tc-spaces'`), 'Spaced out name')
const topicsAfter = JSON.stringify(await rows(`select code, name, subject_id from topics order by id`))
const secondGrid = await topicReport()
check('a second run merges nothing and changes nothing', [secondGrid.filter((r) => r.what === 'merged').length, JSON.stringify(await rows(`select code, name, subject_id from topics order by id`)) === topicsAfter], [0, true])
check(
  'the public count lists a topic only when it has live questions (0012)',
  (await rows(`select topic_code, (objective_count + theory_count)::int as n from public_topic_counts() where topic_code in ('tc-keep', 'tc-near', 'tc-spaces', 'zz') order by 1`)).map((r) => r.topic_code + ' ' + r.n),
  ['tc-keep 3', 'tc-near 1'],
)
await run('look-alikes away', `
  delete from practice_logs where question_id in (select id from questions where bank_code like 'tc-q%');
  delete from questions where bank_code like 'tc-q%';
  delete from topics where code like 'tc-%' or code = 'zz' or length(code) = 64;
`)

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
posthog?.logger[failures.length ? 'error' : 'info']('sql test run finished', { suite: 'sql', passed, failed: failures.length })
// Harness runs have no real user: personless event, one throwaway id per run.
posthog?.capture({
  distinctId: randomUUID(),
  event: 'sql_test_run_completed',
  properties: { passed, failed: failures.length, $process_person_profile: false },
})
await posthog?.shutdown(3000).catch(() => {})
if (failures.length) {
  console.log('Failed:\n  - ' + failures.join('\n  - '))
  process.exit(1)
}
