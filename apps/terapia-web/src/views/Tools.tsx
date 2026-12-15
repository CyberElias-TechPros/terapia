'use client'

import Link from 'next/link'
import { Box, Card, CardActionArea, Typography } from '@mui/material'
import { tokens } from '../theme'
import { planHasContent, useAppState, type AppState } from '../lib/store'

interface Tool {
  href: string
  title: string
  text: string
  minutes: number
  /** A plain note about what the person already has here. Never a score or a target. */
  note: (s: AppState) => string
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const GROUPS: { title: string; about: string; tools: Tool[] }[] = [
  {
    title: 'For a thought that will not let go',
    about: 'Look at it fairly, on paper.',
    tools: [
      {
        href: '/thought-records',
        title: 'Thought record',
        text: 'Take one upsetting thought and weigh the evidence on both sides.',
        minutes: 8,
        note: (s) => {
          const paused = s.thoughtRecords.filter((r) => r.status === 'draft').length
          return paused ? `${plural(paused, 'record', 'records')} paused` : ''
        },
      },
    ],
  },
  {
    title: 'For doing something about it',
    about: 'Small actions and practical problems.',
    tools: [
      {
        href: '/steps',
        title: 'Small steps',
        text: 'Plan one small action, then notice how you feel afterwards.',
        minutes: 3,
        note: (s) => {
          const planned = s.steps.filter((x) => x.status === 'planned').length
          return planned ? `${plural(planned, 'step', 'steps')} planned` : ''
        },
      },
      {
        href: '/problems',
        title: 'Problem solving',
        text: 'Break a real problem into options, a choice and a first step.',
        minutes: 10,
        note: (s) => {
          const paused = s.problems.filter((p) => p.status === 'draft').length
          return paused ? `${plural(paused, 'problem', 'problems')} paused` : ''
        },
      },
    ],
  },
  {
    title: 'For harder moments',
    about: 'Steady yourself now, and plan ahead for next time.',
    tools: [
      { href: '/exercises/grounding', title: '5-4-3-2-1 grounding', text: 'Come back to the present through your senses.', minutes: 5, note: () => '' },
      { href: '/exercises/breathing', title: 'Paced breathing', text: 'Slow the breath: in for 4, out for 6.', minutes: 3, note: () => '' },
      {
        href: '/plan',
        title: 'My plan for harder days',
        text: 'Your early signs, what helps, and who you can contact, in one place.',
        minutes: 10,
        note: (s) => (planHasContent(s.plan) ? 'You have written a plan' : ''),
      },
    ],
  },
]

export default function Tools() {
  const state = useAppState()
  if (!state) return null
  return (
    <>
      <Typography variant="h1">Tools</Typography>
      <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>Everything you can practise here. Use what helps and leave the rest. The journal and the mood check-in have their own pages.</Typography>

      {GROUPS.map((g) => (
        <Box key={g.title} component="section" aria-labelledby={`group-${g.tools[0].href.slice(1)}`} sx={{ mt: 5 }}>
          <Typography variant="h2" id={`group-${g.tools[0].href.slice(1)}`}>
            {g.title}
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
            {g.about}
          </Typography>
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
            {g.tools.map((t) => {
              const note = t.note(state)
              return (
                <Card component="li" key={t.href}>
                  <CardActionArea component={Link} href={t.href} sx={{ p: 2.5, height: '100%' }}>
                    <Typography variant="h3">{t.title}</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      {t.text} About {t.minutes} min.
                    </Typography>
                    {note && (
                      <Typography variant="caption" sx={{ display: 'inline-block', mt: 1, px: 1.25, py: 0.25, borderRadius: 9999, bgcolor: tokens.secondaryContainer, color: tokens.onSecondaryContainer, fontWeight: 700 }}>
                        {note}
                      </Typography>
                    )}
                  </CardActionArea>
                </Card>
              )
            })}
          </Box>
        </Box>
      ))}
    </>
  )
}
