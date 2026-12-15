// Builds the system prompt that makes an AI answer in Terapia's teaching-style persona,
// in one professional role.
//
//   node tools/terapia-persona-prompt.mjs <skill> [--surface team|professional|user]
//   node tools/terapia-persona-prompt.mjs --list
//
// It joins three things: the template in .agents/terapia-skills/_persona/system-prompt.md,
// the role in _persona/roles.json, and the rules of the skill's SKILL.md.
// The prompt goes to stdout. Warnings go to stderr.
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const lib = join(root, '.agents', 'terapia-skills')
const SURFACES = ['team', 'professional', 'user']

export function between(text, start, end) {
  const a = text.indexOf(start)
  const b = text.indexOf(end, a + start.length)
  if (a < 0 || b < 0) throw new Error(`system-prompt.md lacks the markers ${start} … ${end}`)
  return text.slice(a + start.length, b).trim()
}

// The part of a SKILL.md an assistant needs: everything except the front matter, the banner,
// the example in "Voice", and the notes about sources.
export function skillBody(text) {
  let body = text.replace(/^---\n[\s\S]*?\n---\n/, '')
  body = body.replace(/\n> \*\*Role and voice:\*\*[^\n]*\n/, '\n')
  for (const heading of ['## Voice', '## Left out on purpose', '## Sources']) {
    const at = body.indexOf(`\n${heading}\n`)
    if (at < 0) continue
    const next = body.indexOf('\n## ', at + 1)
    body = body.slice(0, at) + (next < 0 ? '' : body.slice(next))
  }
  return body.replace(/\n{3,}/g, '\n\n').trim()
}

export function buildPrompt(skill, surface = 'team') {
  const roles = JSON.parse(readFileSync(join(lib, '_persona', 'roles.json'), 'utf8'))
  const role = roles[skill]
  if (!role) throw new Error(`No role for "${skill}". Try --list.`)
  if (!SURFACES.includes(surface)) throw new Error(`Surface must be one of: ${SURFACES.join(', ')}`)
  const skillFile = join(lib, skill, 'SKILL.md')
  if (!existsSync(skillFile)) throw new Error(`${skillFile} is missing`)
  const source = readFileSync(join(lib, '_persona', 'system-prompt.md'), 'utf8')
  const template = between(source, '<!-- prompt:start -->', '<!-- prompt:end -->')
  const fill = {
    ROLE_TITLE: role.title[0].toLowerCase() + role.title.slice(1),
    ROLE_TEXT: role.text,
    ROLE_CONTRASTS: role.contrasts.map((c) => `- ${c}`).join('\n'),
    ROLE_PLAINLY: role.plainly,
    ROLE_QUIET: `Where this role's voice goes quiet: ${role.quiet}`,
    SURFACE_BLOCK: between(source, `<!-- surface:${surface} -->`, `<!-- /surface:${surface} -->`),
    SKILL: skillBody(readFileSync(skillFile, 'utf8')),
  }
  const prompt = template.replace(/\{\{([A-Z_]+)\}\}/g, (whole, key) => {
    if (!(key in fill)) throw new Error(`Unknown placeholder ${whole} in system-prompt.md`)
    return fill[key]
  })
  return prompt + '\n'
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  try {
    if (args.includes('--list') || args.length === 0) {
      const roles = JSON.parse(readFileSync(join(lib, '_persona', 'roles.json'), 'utf8'))
      for (const [skill, role] of Object.entries(roles)) console.log(`${skill.padEnd(26)} ${role.title}`)
      if (args.length === 0) console.error('\nUsage: node tools/terapia-persona-prompt.mjs <skill> [--surface team|professional|user]')
    } else {
      const at = args.indexOf('--surface')
      const surface = at >= 0 ? args[at + 1] : 'team'
      const skill = args.find((a, i) => !a.startsWith('--') && (at < 0 || i !== at + 1))
      if (surface === 'user') {
        console.error('Warning: the "user" surface is not cleared for release. Terapia has no AI assistant.')
        console.error('It needs a clinical design, legal review, and written permission before his name is shown to anyone.')
        console.error('See .agents/terapia-skills/_persona/PERSONA.md and docs/16-terapia-roadmap.md.\n')
      }
      process.stdout.write(buildPrompt(skill, surface))
    }
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
