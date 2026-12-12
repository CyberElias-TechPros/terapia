#!/usr/bin/env node
// ============================================================
// AceMinds question importer
// Source files → validated SQL (draft status + provenance) → Supabase
//
// Usage:
//   node tools/import-questions.mjs <file-or-dir> --format <jambcbt|canonical|csv>
//       [--source "attribution"] [--licence "terms"] [--prefix code] [--out path.sql]
//
// Formats:
//   jambcbt   { course_id, questions:[{ id, text, options:[..], correct_index, explanation, difficulty }] }
//   canonical { subject, year?, questions:[{ topic?, questionText, options:{A..D}, correctAnswer:'B', explanation?, difficulty? }] }
//   csv       columns: subject,topic,year,stem,opt_a,opt_b,opt_c,opt_d,correct,explanation
//
// Guarantees: imports as status='draft', writes question_sources provenance,
// dedupes on bank_code, validates options/correct answer, reports every skip.
// ============================================================
import fs from 'node:fs'
import path from 'node:path'

// ---------- CLI ----------
const args = process.argv.slice(2)
function flag(name, fallback = null) {
  const i = args.indexOf(`--${name}`)
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback
}
const inputPath = args.find((a) => !a.startsWith('--'))
const format = flag('format', 'jambcbt')
const sourceLabel = flag('source', 'unknown source')
const licenceLabel = flag('licence', 'Terms unknown — verify before commercial use')
const prefix = flag('prefix', 'imp')
const outPath = flag('out', null)

if (!inputPath || !['jambcbt', 'canonical', 'csv'].includes(format)) {
  console.error('Usage: node tools/import-questions.mjs <file-or-dir> --format jambcbt|canonical|csv [--source ...] [--licence ...] [--prefix ...] [--out ...]')
  process.exit(1)
}

// ---------- reference data ----------
const SUBJECT_BY_CODE = {
  ENG: 'Use of English', MTH: 'Mathematics', PHY: 'Physics', CHM: 'Chemistry',
  BIO: 'Biology', ECO: 'Economics', GOV: 'Government', LIT: 'Literature-in-English',
  ACC: 'Accounting', COM: 'Commerce', GEO: 'Geography', CRK: 'Christian Religious Knowledge',
  IRK: 'Islamic Religious Knowledge', CIV: 'Civic Education', HIS: 'History',
}
// jambcbt course_id → canonical code
const COURSE_ID_TO_CODE = {
  eng: 'ENG', mat: 'MTH', phy: 'PHY', che: 'CHM', bio: 'BIO', eco: 'ECO',
  gov: 'GOV', lit: 'LIT', acc: 'ACC', com: 'COM', geo: 'GEO', crk: 'CRK',
  irk: 'IRK', civ: 'CIV', his: 'HIS',
}
const NAME_TO_CODE = Object.fromEntries(
  Object.entries(SUBJECT_BY_CODE).map(([code, name]) => [name.toLowerCase(), code]),
)
const LABELS = ['A', 'B', 'C', 'D', 'E', 'F']

function slug(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}
function sqlStr(s) {
  return `'${String(s ?? '').replace(/'/g, "''")}'`
}
function subjectCodeFrom(raw) {
  const t = String(raw).trim()
  const asCode = t.toUpperCase().replace(/[^A-Z]/g, '')
  if (COURSE_ID_TO_CODE[t.toLowerCase()]) return COURSE_ID_TO_CODE[t.toLowerCase()]
  if (NAME_TO_CODE[t.toLowerCase()]) return NAME_TO_CODE[t.toLowerCase()]
  if (SUBJECT_BY_CODE[asCode]) return asCode
  return asCode.slice(0, 8) || 'MISC'
}
function subjectName(code, rawName) {
  if (SUBJECT_BY_CODE[code]) return SUBJECT_BY_CODE[code]
  const t = String(rawName ?? code).trim()
  return t.charAt(0).toUpperCase() + t.slice(1)
}
function clampDifficulty(d) {
  const n = Number(d)
  if (!Number.isFinite(n)) return 2
  return Math.min(3, Math.max(1, Math.round(n)))
}

// ---------- CSV ----------
function parseCsv(text) {
  const rows = []
  let row = [], field = '', inQ = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQ) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') inQ = false
      else field += c
    } else if (c === '"') inQ = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = '' }
    else if (c !== '\r') field += c
  }
  if (field.length || row.length) { row.push(field); rows.push(row) }
  const header = rows.shift()?.map((h) => h.trim().toLowerCase()) ?? []
  return rows.filter((r) => r.some((c) => c.trim())).map((r) =>
    Object.fromEntries(header.map((h, i) => [h, (r[i] ?? '').trim()])),
  )
}

// ---------- normalisation ----------
// → { code, name } subject, { code, name } topic, { stem, options[], correctIndex, explanation, difficulty, year }
function normalise(rec, format) {
  const problems = []
  let subjectRaw, topicName, stem, options, correctIndex, explanation, difficulty, year, instruction

  if (format === 'jambcbt') {
    subjectRaw = rec.__courseId
    stem = rec.text
    options = Array.isArray(rec.options) ? [...rec.options] : []
    correctIndex = Number(rec.correct_index)
    explanation = rec.explanation
    difficulty = rec.difficulty
    year = rec.year ?? null
    topicName = rec.topic ?? null
    instruction = rec.instruction ?? null
  } else if (format === 'canonical') {
    subjectRaw = rec.__subject
    topicName = rec.topic ?? null
    stem = rec.questionText ?? rec.stem
    const o = rec.options
    if (Array.isArray(o)) options = [...o]
    else if (o && typeof o === 'object') {
      options = LABELS.map((l) => o[l] ?? o[l.toLowerCase()]).filter((v) => v !== undefined && v !== null && v !== '')
    } else options = []
    const ca = String(rec.correctAnswer ?? rec.correct ?? '').trim().toUpperCase()
    correctIndex = LABELS.indexOf(ca) >= 0 ? LABELS.indexOf(ca) : Number(ca)
    explanation = rec.explanation
    difficulty = rec.difficulty === 'medium' ? 2 : rec.difficulty === 'hard' ? 3 : rec.difficulty === 'easy' ? 1 : rec.difficulty
    year = rec.year ?? null
    instruction = rec.instruction ?? rec.section ?? null
  } else {
    // csv
    subjectRaw = rec.subject
    topicName = rec.topic || null
    stem = rec.stem ?? rec.question
    options = [rec.opt_a, rec.opt_b, rec.opt_c, rec.opt_d, rec.opt_e].filter((v) => v && v.trim())
    const ca = String(rec.correct ?? '').trim().toUpperCase()
    correctIndex = LABELS.indexOf(ca) >= 0 ? LABELS.indexOf(ca) : Number(ca)
    explanation = rec.explanation
    difficulty = rec.difficulty
    year = rec.year || null
    instruction = rec.instruction ?? rec.section ?? null
  }

  if (instruction && stem && !stem.startsWith(instruction)) stem = `${instruction}\n${stem}`
  if (typeof stem === 'string') stem = stem.trim()
  if (!stem || stem.length < 5) problems.push('stem too short/empty')
  if (!Array.isArray(options) || options.length < 2) problems.push('need ≥2 options')
  else if (options.length > LABELS.length) problems.push('too many options')
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= (options?.length ?? 0)) {
    problems.push('correct answer missing/out of range')
  }
  if (problems.length) return { problems }

  const code = subjectCodeFrom(subjectRaw)
  const topicBase = topicName ? slug(topicName) : 'gen'
  return {
    problems: [],
    subject: { code, name: subjectName(code, subjectRaw) },
    topic: {
      code: `${code.toLowerCase()}-${topicBase}`.slice(0, 60),
      name: topicName ? String(topicName).trim() : 'General',
    },
    stem,
    options: options.map((o) => String(o).trim()).filter(Boolean),
    correctIndex,
    explanation: String(explanation ?? '').trim(),
    difficulty: clampDifficulty(difficulty),
    year: year && Number.isFinite(Number(year)) ? Number(year) : null,
  }
}

// ---------- SQL generation ----------
function generateSql(records, meta) {
  const lines = [
    `-- ============================================================`,
    `-- AceMinds import — ${meta.source}`,
    `-- Generated ${new Date().toISOString()} by tools/import-questions.mjs`,
    `-- ${meta.count} questions, ALL AS status='draft' (publish via review workflow)`,
    `-- Licence on file: ${meta.licence}`,
    `-- ============================================================`,
    `begin;`,
    ``,
  ]

  // subjects
  lines.push('-- Subjects')
  for (const s of meta.subjects) {
    lines.push(`insert into subjects (code, name) values (${sqlStr(s.code)}, ${sqlStr(s.name)}) on conflict (code) do nothing;`)
  }
  lines.push('')

  // topics — idempotent: skip if code exists OR same (subject, name) already exists
  lines.push('-- Topics (created only when neither code nor subject+name exists)')
  for (const t of meta.topics) {
    lines.push(
      `insert into topics (code, subject_id, name)\n` +
      `select ${sqlStr(t.code)}, s.id, ${sqlStr(t.name)} from subjects s\n` +
      `where s.code = ${sqlStr(t.subjectCode)}\n` +
      `  and not exists (\n` +
      `    select 1 from topics t where t.subject_id = s.id\n` +
      `      and (t.code = ${sqlStr(t.code)} or t.name = ${sqlStr(t.name)})\n` +
      `  )\n` +
      `on conflict (code) do nothing;`,
    )
  }
  lines.push('')

  // questions + options
  lines.push('-- Questions (draft) + options + provenance')
  for (const r of records) {
    const optValues = r.options
      .map((content, i) => `(${sqlStr(LABELS[i])}, ${sqlStr(content)}, ${i + 1}, ${i === r.correctIndex ? 'true' : 'false'})`)
      .join(',\n         ')
    // resolve topic by code first, then by (subject, name) — deterministic single row
    const topicRef =
      `(select t.id from topics t join subjects s2 on s2.id = t.subject_id\n` +
      `         where s2.code = ${sqlStr(r.subject.code)}\n` +
      `           and (t.code = ${sqlStr(r.topic.code)} or t.name = ${sqlStr(r.topic.name)})\n` +
      `         order by (t.code = ${sqlStr(r.topic.code)}) desc\n` +
      `         limit 1)`
    lines.push(
      `with ins as (\n` +
      `  insert into questions (bank_code, topic_id, type, difficulty, year, status, stem, explanation)\n` +
      `  select ${sqlStr(r.bankCode)}, ${topicRef}, 'mcq', ${r.difficulty}, ${r.year === null ? 'null' : r.year}, 'draft',\n` +
      `         ${sqlStr(r.stem)}, ${sqlStr(r.explanation)}\n` +
      `  on conflict (bank_code) do nothing\n` +
      `  returning id\n` +
      `)\n` +
      `insert into question_options (question_id, label, content, position, is_correct)\n` +
      `select ins.id, v.label, v.content, v.pos, v.correct\n` +
      `from ins\n` +
      `cross join (values\n` +
      `         ${optValues}\n` +
      `       ) as v(label, content, pos, correct);`,
    )
    lines.push(
      `insert into question_sources (question_id, source, licence)\n` +
      `select q.id, ${sqlStr(meta.source)}, ${sqlStr(meta.licence)} from questions q\n` +
      `where q.bank_code = ${sqlStr(r.bankCode)}\n` +
      `  and not exists (select 1 from question_sources s where s.question_id = q.id and s.source = ${sqlStr(meta.source)});`,
    )
    lines.push('')
  }

  lines.push('commit;')
  return lines.join('\n')
}

// ---------- driver ----------
function collectFiles(p) {
  const st = fs.statSync(p)
  if (st.isDirectory()) {
    const out = []
    for (const entry of fs.readdirSync(p)) {
      const full = path.join(p, entry)
      const s = fs.statSync(full)
      if (s.isDirectory()) out.push(...collectFiles(full))
      else if (entry.endsWith('.json') || entry.endsWith('.csv')) out.push(full)
    }
    return out
  }
  return [p]
}

const files = collectFiles(inputPath)
const normalised = []
const skipped = []
let bankSeq = 0

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8')
  const base = path.basename(file, path.extname(file))

  if (format === 'csv' || file.endsWith('.csv')) {
    for (const [i, rec] of parseCsv(text).entries()) {
      bankSeq++
      const n = normalise(rec, 'csv')
      if (n.problems.length) skipped.push({ where: `${base}#${i + 1}`, reason: n.problems.join('; ') })
      else normalised.push({ ...n, bankCode: `${prefix}-${slug(n.subject.code)}-${String(bankSeq).padStart(5, '0')}` })
    }
    continue
  }

  let json
  try { json = JSON.parse(text) } catch (e) { skipped.push({ where: base, reason: `invalid JSON: ${e.message}` }); continue }

  if (format === 'jambcbt') {
    const courseId = json.course_id ?? base
    for (const [i, q] of (json.questions ?? []).entries()) {
      bankSeq++
      const n = normalise({ ...q, __courseId: courseId }, 'jambcbt')
      if (n.problems.length) skipped.push({ where: `${base}#${i + 1}`, reason: n.problems.join('; ') })
      else normalised.push({ ...n, bankCode: `${prefix}-${slug(n.subject.code)}-${slug(String(q.id ?? bankSeq))}`.slice(0, 80) })
    }
  } else if (format === 'canonical') {
    const subject = json.subject ?? base
    for (const [i, q] of (json.questions ?? []).entries()) {
      bankSeq++
      const n = normalise({ ...q, __subject: subject }, 'canonical')
      if (n.problems.length) skipped.push({ where: `${base}#${i + 1}`, reason: n.problems.join('; ') })
      else normalised.push({ ...n, bankCode: `${prefix}-${slug(n.subject.code)}-${String(bankSeq).padStart(5, '0')}` })
    }
  } else {
    skipped.push({ where: base, reason: `unsupported JSON layout for format=${format}` })
  }
}

// dedupe within batch (same bank_code)
const seen = new Set()
const finalRecords = normalised.filter((r) => (seen.has(r.bankCode) ? (skipped.push({ where: r.bankCode, reason: 'duplicate bank_code in batch' }), false) : (seen.add(r.bankCode), true)))

const subjects = [...new Map(finalRecords.map((r) => [r.subject.code, r.subject])).values()]
const topics = [...new Map(finalRecords.map((r) => [r.topic.code, { ...r.topic, subjectCode: r.subject.code }])).values()]

const out =
  outPath ??
  path.join('supabase', 'aceminds', 'imports', `${slug(path.basename(inputPath))}-${format}.sql`)

if (finalRecords.length) {
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, generateSql(finalRecords, { source: sourceLabel, licence: licenceLabel, count: finalRecords.length, subjects, topics }))
}

// report
console.log('──── import report ────')
console.log(`format:        ${format}`)
console.log(`source:        ${sourceLabel}`)
console.log(`files:         ${files.length}`)
console.log(`imported:      ${finalRecords.length} (as draft)`)
console.log(`skipped:       ${skipped.length}`)
for (const s of subjects) {
  const n = finalRecords.filter((r) => r.subject.code === s.code).length
  console.log(`  ${s.code.padEnd(5)} ${s.name.padEnd(28)} ${n}`)
}
if (skipped.length) {
  console.log('skipped detail (first 20):')
  for (const s of skipped.slice(0, 20)) console.log(`  - ${s.where}: ${s.reason}`)
}
console.log(`sql:           ${out}`)
console.log('')
console.log('Next: run the SQL in Supabase SQL Editor → review drafts → publish (Admin CMS).')
