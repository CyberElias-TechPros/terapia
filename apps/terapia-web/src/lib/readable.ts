import { LESSONS } from './content'
import type { AppState } from './store'

/**
 * "Download a copy to read": the same notes as "Download my data", as plain text that opens
 * in any app and prints. It cannot be restored from; the data file is for that.
 */

const DAY = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })
const day = (iso: string | null | undefined) => {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : DAY.format(d)
}

const AFTER: Record<string, string> = { worse: 'worse', same: 'about the same', little_better: 'a little better', better: 'better' }
const STATUS: Record<string, string> = { planned: 'Planned', done: 'Done', partly: 'Partly done', not_done: 'Not this time' }

export function readableCopy(s: AppState, madeAt = new Date()): string {
  const out: string[] = []
  const line = (text = '') => out.push(text)
  const heading = (text: string) => {
    line()
    line(text.toUpperCase())
    line('='.repeat(text.length))
  }
  const field = (label: string, value: string | null | undefined) => {
    const v = (value ?? '').trim()
    if (v) line(`${label}: ${v}`)
  }
  const block = (label: string, value: string | null | undefined) => {
    const v = (value ?? '').trim()
    if (!v) return
    line(`${label}:`)
    for (const l of v.split('\n')) line(`  ${l}`)
  }

  line('Terapia: my notes')
  line(`Made on ${DAY.format(madeAt)}. These notes were kept only on the device this file came from.`)
  line('This copy is for reading and printing. It is private: keep it somewhere safe.')

  if (s.plan.updatedAt || s.plan.contacts.length) {
    heading('My plan for harder days')
    block('My early signs', s.plan.earlySigns)
    block('What helps', s.plan.helps)
    block('What makes it worse', s.plan.worsens)
    if (s.plan.contacts.length) {
      line('People I can contact:')
      for (const c of s.plan.contacts) line(`  ${[c.name.trim(), c.phone.trim()].filter(Boolean).join(', ')}`)
    }
    block('When I will get more help', s.plan.moreHelp)
  }

  if (s.thoughtRecords.length) {
    heading('Thought records')
    for (const r of s.thoughtRecords) {
      line()
      line(`${day(r.occurredAt)}${r.status === 'draft' ? ' (not finished)' : ''}`)
      block('What happened', r.situation)
      block('The thought', r.thoughts)
      field('Thinking patterns I noticed', r.patterns.join(', '))
      field('Feelings', r.emotions.join(', '))
      if (r.emotionIntensity !== null) line(`How strong, before: ${r.emotionIntensity} out of 10`)
      block('What supports the thought', r.evidenceFor)
      block('What does not support it', r.evidenceAgainst)
      block('A more balanced thought', r.balancedThought)
      if (r.reRating !== null) line(`How strong, after: ${r.reRating} out of 10`)
    }
  }

  if (s.problems.length) {
    heading('Problem solving')
    for (const p of s.problems) {
      line()
      line(`${day(p.createdAt)}${p.status === 'draft' ? ' (not finished)' : ''}`)
      block('The problem', p.problem)
      p.options.forEach((o, i) => {
        if (!o.text.trim()) return
        line(`Option ${i + 1}${o.id === p.chosenOptionId ? ' (the one I chose)' : ''}: ${o.text.trim()}`)
        field('  Good about it', o.good)
        field('  Hard about it', o.hard)
      })
      field('My first step', p.firstStep)
      field('When and where', p.firstStepWhen)
      block('What happened', p.outcome)
    }
  }

  if (s.steps.length) {
    heading('Small steps')
    for (const x of s.steps) {
      line()
      line(`${day(x.createdAt)}: ${x.what.trim()}`)
      field('When and where', x.when)
      line(`How it went: ${STATUS[x.status] ?? x.status}`)
      if (x.after) line(`Afterwards I felt: ${AFTER[x.after] ?? x.after}`)
      block('What I noticed', x.noticed)
    }
  }

  if (s.journal.length) {
    heading('Journal')
    for (const e of s.journal) {
      line()
      line(`${day(e.occurredAt)}${e.title.trim() ? `: ${e.title.trim()}` : ''}`)
      field('Tags', e.tags.join(', '))
      for (const l of e.body.trim().split('\n')) line(l)
    }
  }

  if (s.moods.length) {
    heading('Mood check-ins')
    for (const m of s.moods) {
      line(`${day(m.occurredAt)}: ${m.emotion.trim()}, ${m.intensity} out of 10${m.note.trim() ? `. ${m.note.trim().replace(/\s*\n\s*/g, ' ')}` : ''}`)
    }
  }

  if (s.lessonProgress.length) {
    heading('Lessons read')
    for (const p of s.lessonProgress) line(`${LESSONS.find((l) => l.slug === p.slug)?.title ?? p.slug}${day(p.completedAt) ? `, ${day(p.completedAt)}` : ''}`)
  }

  line()
  return out.join('\n')
}
