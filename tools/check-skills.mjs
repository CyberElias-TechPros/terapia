#!/usr/bin/env node
// Checks the skills libraries: .agents/skills (AceMinds) and .agents/terapia-skills (Terapia).
// Run: node tools/check-skills.mjs
// Fails (exit 1) when a skill is missing its SKILL.md, has too few sources from different
// owners, lists a source it does not hold, lacks a licence file, or links to a missing file.
// AceMinds skills need ten sources. Terapia's need six: public skills about mental health
// work are scarce, and a thin honest list is better than padding.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const LIBRARIES = [
  { dir: 'skills', label: 'AceMinds', minSources: 10 },
  { dir: 'terapia-skills', label: 'Terapia', minSources: 6, persona: true },
]
const problems = []
const summaries = []

for (const library of LIBRARIES) {
const lib = join(root, '.agents', library.dir)
const MIN_SOURCES = library.minSources
const bad = (skill, msg) => problems.push(`${library.dir}/${skill}: ${msg}`)
if (!existsSync(lib)) { bad('library', 'folder is missing'); continue }

const skills = readdirSync(lib).filter((d) => !d.startsWith('_') && statSync(join(lib, d)).isDirectory())
if (skills.length === 0) bad('library', 'no skills found')
const licences = new Set(existsSync(join(lib, '_licenses')) ? readdirSync(join(lib, '_licenses')) : [])
const index = existsSync(join(lib, 'README.md')) ? readFileSync(join(lib, 'README.md'), 'utf8') : ''
if (!index) bad('library', 'README.md is missing')

let personaRoles = {}
if (library.persona) {
  const personaDir = join(lib, '_persona')
  for (const f of ['PERSONA.md', 'system-prompt.md', 'roles.json']) {
    if (!existsSync(join(personaDir, f))) bad('_persona', `${f} is missing`)
  }
  if (existsSync(join(personaDir, 'roles.json'))) {
    try { personaRoles = JSON.parse(readFileSync(join(personaDir, 'roles.json'), 'utf8')) } catch { bad('_persona', 'roles.json is not valid JSON') }
    for (const name of Object.keys(personaRoles)) if (!skills.includes(name)) bad('_persona', `roles.json names "${name}", which is not a skill`)
  }
  if (existsSync(join(personaDir, 'system-prompt.md'))) {
    const prompt = readFileSync(join(personaDir, 'system-prompt.md'), 'utf8')
    // The prompt must keep the lines that keep the assistant honest and safe for people in distress.
    for (const must of ['<!-- prompt:start -->', '<!-- prompt:end -->', 'Your name is Ellis Graham', 'You are an AI, and you say so if asked', 'Quote exactly, with the reference', 'Never treat distress as a lack of faith', 'Never suggest prayer instead of a doctor', '<!-- surface:team -->', '<!-- surface:professional -->', '<!-- surface:user -->']) {
      if (!prompt.includes(must)) bad('_persona', `system-prompt.md lacks "${must}"`)
    }
  }
  for (const f of ['PERSONA.md', 'system-prompt.md']) if (existsSync(join(personaDir, f))) checkLinks('_persona', join(personaDir, f))
}

function checkLinks(skill, file) {
  const text = readFileSync(file, 'utf8')
  for (const m of text.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
    const target = m[1]
    if (/^[a-z]+:/i.test(target)) continue
    if (!existsSync(resolve(dirname(file), target))) bad(skill, `${file.slice(lib.length + 1)} links to missing ${target}`)
  }
}

// Paths the skills name inside the repo must exist, so a renamed file is noticed.
function checkRepoPaths(skill, file) {
  const text = readFileSync(file, 'utf8')
  for (const m of text.matchAll(/`((?:apps|supabase|docs|tools|terapia|\.github)\/[^`\s*<>]+)`/g)) {
    if (!existsSync(join(root, m[1]))) bad(skill, `SKILL.md names ${m[1]}, which does not exist`)
  }
}

let totalSources = 0
for (const skill of skills.sort()) {
  const dir = join(lib, skill)
  const skillFile = join(dir, 'SKILL.md')
  if (!existsSync(skillFile)) { bad(skill, 'SKILL.md is missing'); continue }
  const text = readFileSync(skillFile, 'utf8')
  const front = /^---\n([\s\S]*?)\n---\n/.exec(text)
  if (!front) bad(skill, 'SKILL.md has no front matter')
  else {
    const name = /^name:\s*(.+)$/m.exec(front[1])?.[1].trim()
    const desc = /^description:\s*(.+)$/m.exec(front[1])?.[1].trim() ?? ''
    if (name !== skill) bad(skill, `front matter name is "${name}", folder is "${skill}"`)
    if (desc.length < 40) bad(skill, 'description is missing or too short')
    if (!/\bUse (when|for|on|before)\b/.test(desc)) bad(skill, 'description does not say when to use the skill')
  }
  for (const heading of ['## When to use', '## Rules', '## Steps', '## Done means', '## Left out on purpose', '## Sources']) {
    if (!text.includes(`\n${heading}\n`)) bad(skill, `SKILL.md lacks the section "${heading}"`)
  }
  if (library.persona) {
    // Terapia skills also carry a role and voice, and a matching entry in _persona/roles.json.
    if (!text.includes('\n## Voice\n')) bad(skill, 'SKILL.md lacks the section "## Voice"')
    if (!text.includes('](../_persona/PERSONA.md)')) bad(skill, 'SKILL.md does not link the persona file')
    if (!personaRoles[skill]) bad(skill, 'no role in _persona/roles.json')
  }
  checkLinks(skill, skillFile)
  checkRepoPaths(skill, skillFile)
  if (!existsSync(join(dir, 'consensus.md'))) bad(skill, 'consensus.md is missing')
  if (!index.includes(`(${skill}/SKILL.md)`)) bad(skill, `not listed in .agents/${library.dir}/README.md`)

  const srcDir = join(dir, 'sources')
  if (!existsSync(srcDir)) { bad(skill, 'sources/ is missing'); continue }
  const files = readdirSync(srcDir).filter((f) => /^\d\d-.+\.md$/.test(f))
  totalSources += files.length
  const owners = new Set(files.map((f) => f.replace(/^\d\d-/, '').split('--')[0].toLowerCase()))
  if (files.length < MIN_SOURCES) bad(skill, `${files.length} sources, need ${MIN_SOURCES}`)
  if (owners.size < MIN_SOURCES) bad(skill, `${owners.size} different owners, need ${MIN_SOURCES}`)
  for (const f of files) if (readFileSync(join(srcDir, f), 'utf8').trim().length < 500) bad(skill, `source ${f} is nearly empty`)
  if (existsSync(join(srcDir, 'SKILL.md'))) bad(skill, 'a source is named SKILL.md and would be loaded as a skill')

  const listFile = join(srcDir, 'README.md')
  if (!existsSync(listFile)) { bad(skill, 'sources/README.md is missing'); continue }
  const list = readFileSync(listFile, 'utf8')
  const rows = list.split('\n').filter((l) => /^\| \d+ \|/.test(l))
  if (rows.length !== files.length) bad(skill, `sources/README.md lists ${rows.length} rows for ${files.length} files`)
  for (const row of rows) {
    const repo = /\[([^\]]+\/[^\]]+)\]\(https:\/\/github\.com\//.exec(row)?.[1]
    const copy = /\[`(\d\d-[^`]+\.md)`\]/.exec(row)?.[1]
    if (!repo || !copy) { bad(skill, `unreadable row in sources/README.md: ${row.slice(0, 60)}`); continue }
    if (!files.includes(copy)) bad(skill, `sources/README.md names ${copy}, which is not there`)
    if (!/\/blob\/[0-9a-f]{40}\//.test(row)) bad(skill, `${copy} is not pinned to a commit`)
    if (!licences.has(`${repo.replace('/', '--')}.txt`)) bad(skill, `no licence file for ${repo}`)
  }
}

summaries.push(`${library.label} skills OK: ${skills.length} skills, ${totalSources} sources, ${licences.size} licence files.`)
}

if (problems.length) {
  console.error(`Skills libraries: ${problems.length} problem(s)`)
  for (const p of problems) console.error(`  - ${p}`)
  process.exit(1)
}
for (const line of summaries) console.log(line)
