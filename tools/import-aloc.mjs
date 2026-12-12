// ============================================================
// ALOC Station bulk fetcher → canonical JSON for import-questions.mjs
//
//   ALOC_API_KEY=aloc_live_... node tools/import-aloc.mjs [options]
//   node tools/import-aloc.mjs --key aloc_live_... [options]
//
// Options:
//   --exams jamb,waec,neco,post_utme   default: all four
//   --max-credits N    stop after N API calls (1 credit each; default 900 — free tier = 1,000/mo)
//   --delay MS         pause between calls (default 2500 ≈ 24/min, under the 30/min free limit)
//   --limit N          page size, max 15 (default 15)
//   --out DIR          output dir (default supabase/aceminds/imports/aloc)
//
// Output: <out>/<exam>-<SUBJECT>.json in the importer's `canonical` format:
//   { subject: "MTH", year: 2019, questions: [{ questionText, options:{A..D}, correctAnswer:"B", explanation? }] }
// then:  node tools/import-questions.mjs <out> --format canonical --prefix aloc \
//          --source "ALOC Station (aloc.com.ng)" --licence "ALOC terms: attribution required, no raw-data resale"
//
// Terms honoured: attribution via question_sources, no resale of raw dumps,
// answers stay behind our engine. Explanations (L3, 10 cr/req) are NOT fetched
// on the free tier — questions land with empty explanation for later enrichment.
// ============================================================
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const args = process.argv.slice(2)
function flag(name, fallback = null) {
  const i = args.indexOf(`--${name}`)
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback
}

const apiKey = flag('key', process.env.ALOC_API_KEY ?? null)
const exams = (flag('exams', 'jamb,waec,neco,post_utme') || '').split(',').map((s) => s.trim()).filter(Boolean)
const maxCredits = Number(flag('max-credits', '900'))
const delayMs = Number(flag('delay', '2500'))
const limit = Math.min(15, Math.max(1, Number(flag('limit', '15'))))
const outDir = flag('out', 'supabase/aceminds/imports/aloc')
const BASE = 'https://dev.aloc.com.ng/api/v1'

if (!apiKey) {
  console.error('Missing API key. Set ALOC_API_KEY or pass --key aloc_live_...')
  console.error('Free key: https://aloc.com.ng/register (1,000 credits/month)')
  process.exit(1)
}

// ALOC subject names → our canonical codes (same mapping as the importer)
const SUBJECT_TO_CODE = {
  mathematics: 'MTH', 'maths': 'MTH',
  'english language': 'ENG', english: 'ENG', 'use of english': 'ENG',
  physics: 'PHY', chemistry: 'CHM', biology: 'BIO',
  economics: 'ECO', government: 'GOV',
  'literature-in-english': 'LIT', literature: 'LIT', 'literature in english': 'LIT',
  commerce: 'COM', 'financial accounting': 'ACC', accounting: 'ACC',
  geography: 'GEO', 'agricultural science': 'AGR', agriculture: 'AGR',
  'civic education': 'CIV', 'computer studies': 'CST', computer: 'CST',
  history: 'HIS', 'christian religious knowledge': 'CRK', 'religious studies': 'CRK',
  'islamic religious knowledge': 'IRK', 'further mathematics': 'MTH',
}
function codeForSubject(raw) {
  const t = String(raw ?? '').trim().toLowerCase().replace(/[_-]+/g, ' ')
  if (SUBJECT_TO_CODE[t]) return SUBJECT_TO_CODE[t]
  const compact = t.replace(/\s+/g, '')
  for (const [k, v] of Object.entries(SUBJECT_TO_CODE)) {
    if (k.replace(/\s+/g, '') === compact) return v
  }
  const guess = t.replace(/[^a-z]/g, '').toUpperCase().slice(0, 4)
  return guess || 'MISC'
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const seen = new Set() // cross-exam dedup: sha256(stem|options|correct)
let calls = 0
let stoppedReason = 'completed'

async function get(url, attempt = 0) {
  if (calls >= maxCredits) {
    stoppedReason = `max-credits (${maxCredits}) reached`
    return null
  }
  calls += 1
  const res = await fetch(url, { headers: { 'X-API-Key': apiKey, Accept: 'application/json' } })
  if (res.status === 429) {
    const wait = Number(res.headers.get('retry-after') ?? 5)
    console.log(`  rate-limited — waiting ${wait}s`)
    await sleep(wait * 1000)
    calls -= 1 // retry does not consume an extra credit slot in our budget
    return get(url, attempt + 1)
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`HTTP ${res.status} ${res.statusText}: ${body.slice(0, 300)}`)
  }
  return res.json()
}

function normalize(q) {
  const opts = q.options ?? {}
  const labels = ['A', 'B', 'C', 'D', 'E', 'F']
  const options = {}
  for (const l of labels) {
    const v = opts[l] ?? opts[l.toLowerCase()]
    if (v !== undefined && v !== null && String(v).trim() !== '') options[l] = String(v)
  }
  const correct = String(q.correctAnswer ?? '').trim().toUpperCase()
  if (!q.text || Object.keys(options).length < 2 || !labels.includes(correct)) return null
  if (!(correct in options)) return null

  let stem = String(q.text).trim()
  if (q.hasPassage && q.section) stem = `Passage:\n${String(q.section).trim()}\n\n${stem}`

  const fingerprint = crypto
    .createHash('sha256')
    .update(`${stem}|${labels.map((l) => options[l] ?? '').join('|')}|${correct}`)
    .digest('hex')
  if (seen.has(fingerprint)) return null
  seen.add(fingerprint)

  return {
    questionText: stem,
    options,
    correctAnswer: correct,
    explanation: '', // L3 explanations cost 10 credits/req — enrich later
    __year: Number(q.year) || null,
    __exam: String(q.examType ?? '').toLowerCase(),
  }
}

const report = { startedAt: new Date().toISOString(), exams: {}, creditsUsed: 0, fetched: 0, written: 0, skipped: 0 }

for (const exam of exams) {
  let cursor = null
  const bySubject = new Map()
  let pages = 0
  console.log(`\n== ${exam} ==`)
  while (true) {
    const u = new URL(`${BASE}/questions`)
    u.searchParams.set('examType', exam)
    u.searchParams.set('limit', String(limit))
    u.searchParams.set('contentSource', 'historical')
    if (cursor) u.searchParams.set('cursor', cursor)

    let json
    try {
      json = await get(u.toString())
    } catch (e) {
      console.error(`  ! ${e.message}`)
      stoppedReason = `error on ${exam}: ${e.message}`
      break
    }
    if (!json) break

    pages += 1
    const rows = Array.isArray(json.data) ? json.data : []
    for (const raw of rows) {
      report.fetched += 1
      const n = normalize(raw)
      if (!n) {
        report.skipped += 1
        continue
      }
      const code = codeForSubject(raw.subject)
      if (!bySubject.has(code)) bySubject.set(code, [])
      bySubject.get(code).push(n)
    }
    const credits = json.meta?.creditsUsed
    if (typeof credits === 'number') report.creditsUsed += credits

    process.stdout.write(`  page ${pages}: +${rows.length} (total ${[...bySubject.values()].reduce((a, b) => a + b.length, 0)})\r`)
    if (!json.pagination?.hasMore || !json.pagination.nextCursor) break
    cursor = json.pagination.nextCursor
    await sleep(delayMs)
  }

  // write canonical files per subject
  let written = 0
  for (const [code, qs] of bySubject) {
    if (qs.length === 0) continue
    const file = path.join(outDir, `${exam}-${code}.json`)
    fs.mkdirSync(outDir, { recursive: true })
    // split into subject files: one canonical record per (subject, year) group kept simple —
    // import-questions.mjs reads { subject, year?, questions[] } per file; year varies, so
    // we write per subject with per-question years dropped into topic-free records grouped by year
    const byYear = new Map()
    for (const q of qs) {
      const y = q.__year ?? 'unknown'
      if (!byYear.has(y)) byYear.set(y, [])
      byYear.get(y).push({ questionText: q.questionText, options: q.options, correctAnswer: q.correctAnswer, explanation: q.explanation })
    }
    // one file per subject; years merged (importer tolerates missing year)
    const flat = qs.map((q) => ({ questionText: q.questionText, options: q.options, correctAnswer: q.correctAnswer, explanation: q.explanation }))
    const record = { subject: code, year: qs.find((q) => q.__year)?.__year ?? null, questions: flat }
    fs.writeFileSync(file, JSON.stringify(record, null, 1))
    written += flat.length
    void byYear
  }
  report.exams[exam] = { pages, questions: [...bySubject.values()].reduce((a, b) => a + b.length, 0) }
  report.written += written
  console.log(`\n  wrote ${written} questions across ${bySubject.size} subjects`)
  if (stoppedReason !== 'completed' && stoppedReason !== 'completed') break
  if (stoppedReason.startsWith('max-credits')) break
  await sleep(delayMs)
}

report.finishedAt = new Date().toISOString()
report.stoppedReason = stoppedReason
report.uniqueQuestions = seen.size
fs.mkdirSync(outDir, { recursive: true })
fs.writeFileSync(path.join(outDir, '_report.json'), JSON.stringify(report, null, 2))

console.log(`\nDone: ${report.written} unique questions written to ${outDir}/`)
console.log(`API calls: ${calls} · stopped: ${stoppedReason}`)
console.log(`Next: node tools/import-questions.mjs ${outDir} --format canonical --prefix aloc \\`)
console.log(`        --source "ALOC Station (aloc.com.ng)" --licence "ALOC terms: attribution, no raw-data resale"`)
