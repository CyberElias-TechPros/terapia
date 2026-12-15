#!/usr/bin/env node
// Builds supabase/aceminds/ops/go-live.sql: the scripts that take a database from
// "migrations 0001–0005 applied" to "whole bank live, every exam on", in the one order
// that works, as a single file to paste into the Supabase SQL Editor.
//
//   node tools/build-go-live.mjs          write the file
//   node tools/build-go-live.mjs --check  exit 1 if the file is out of date (CI)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'aceminds')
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
const out = path.join(root, 'ops', 'go-live.sql')

const header = `-- ============================================================
-- AceMinds — GO LIVE: the whole question bank, every exam, in one run
--
-- GENERATED FILE — do not edit. Edit the parts and run: node tools/build-go-live.mjs
--
-- How to use: Supabase → SQL Editor → paste this whole file → Run.
-- It is safe to run again; a second run changes nothing.
--
-- It runs, in this order:
${parts.map((p, i) => `--   ${i + 1}. ${p}`).join('\n')}
--
-- When it finishes, the result grid shows what is live and how each kind of question is
-- served. Deploy the two edge functions in the same sitting
-- (docs/10-aceminds-operations-runbook.md §1), then run ops/launch-check.sql.
-- ============================================================
`

const body = parts
  .map((p) => {
    const sql = fs.readFileSync(path.join(root, p), 'utf8').trim()
    return `\n\n-- >>>>>>>>>>>>>>>>>>>>  ${p}  >>>>>>>>>>>>>>>>>>>>\n\n${sql}\n\n-- <<<<<<<<<<<<<<<<<<<<  ${p}  <<<<<<<<<<<<<<<<<<<<`
  })
  .join('')

const next = header + body + '\n'

if (process.argv.includes('--check')) {
  const current = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : ''
  if (current !== next) {
    console.error('supabase/aceminds/ops/go-live.sql is out of date. Run: node tools/build-go-live.mjs')
    process.exit(1)
  }
  console.log('go-live.sql is up to date')
} else {
  fs.writeFileSync(out, next)
  console.log(`wrote ${path.relative(process.cwd(), out)} (${next.length} bytes)`)
}
