'use client'

import Link from 'next/link'
import { Box, Button, Card, CardActionArea, CardContent, Chip, Link as MuiLink, Typography } from '@mui/material'
import ArrowForward from '@mui/icons-material/ArrowForward'
import { Eyebrow, PrivateNote } from '../components/bits'
import { mono, tokens } from '../theme'
import { LESSONS } from '../lib/content'
import { useAppState, type AppState } from '../lib/store'

const QUICK_FEELINGS = ['Calm', 'Tired', 'Anxious', 'Hopeful', 'Sad', 'Overwhelmed']

interface Suggestion {
  eyebrow: string
  minutes: number
  title: string
  text: string
  action: string
  href: string
}

/** One gentle suggestion. A paused thought record comes first, then the next unread lesson. */
function suggest(state: AppState): Suggestion {
  const draft = state.thoughtRecords.find((r) => r.status === 'draft')
  if (draft) {
    return {
      eyebrow: 'Where you left off',
      minutes: 5,
      title: 'Your paused thought record',
      text: 'It is saved exactly as you left it. Pick it up whenever you are ready, or leave it.',
      action: 'Continue thought record',
      href: `/thought-records/write?id=${draft.id}`,
    }
  }
  const problem = state.problems.find((p) => p.status === 'draft')
  if (problem) {
    return {
      eyebrow: 'Where you left off',
      minutes: 5,
      title: 'Your paused problem',
      text: 'It is saved exactly as you left it. Pick it up whenever you are ready, or leave it.',
      action: 'Continue problem solving',
      href: `/problems/write?id=${problem.id}`,
    }
  }
  const read = new Set(state.lessonProgress.map((p) => p.slug))
  const next = LESSONS.find((l) => !read.has(l.slug))
  if (next) {
    return {
      eyebrow: `Suggested · Level ${next.level}`,
      minutes: next.minutes,
      title: next.title,
      text: next.summary,
      action: read.size === 0 ? 'Start the first lesson' : 'Read this lesson',
      href: `/learn/${next.slug}`,
    }
  }
  return {
    eyebrow: 'Suggested',
    minutes: 8,
    title: 'Examine an automatic thought',
    text: 'When a stressful thought feels like a fact, walking through the evidence for and against it can help you find a steadier view.',
    action: 'Start a thought record',
    href: '/thought-records/write',
  }
}

const SHORTCUTS = [
  { href: '/thought-records/write', title: 'Thought record', text: 'Look closely at one thought', minutes: 8 },
  { href: '/exercises/grounding', title: '5-4-3-2-1 grounding', text: 'Come back to the present', minutes: 5 },
  { href: '/exercises/breathing', title: 'Paced breathing', text: 'Slow the breath, in 4, out 6', minutes: 3 },
  { href: '/steps', title: 'Small steps', text: 'Plan one small action', minutes: 3 },
  { href: '/problems', title: 'Problem solving', text: 'Options, a choice, a first step', minutes: 10 },
  { href: '/plan', title: 'My plan for harder days', text: 'What helps, and who to contact', minutes: 10 },
]

export default function Today() {
  const state = useAppState()
  if (!state) return null
  const name = state.profile?.displayName
  const s = suggest(state)
  const lessonsRead = state.lessonProgress.length
  const recordsDone = state.thoughtRecords.filter((r) => r.status === 'complete').length
  const exercisesDone = state.exerciseProgress.reduce((n, p) => n + p.timesCompleted, 0)
  const stepsTaken = state.steps.filter((x) => x.status === 'done' || x.status === 'partly').length
  const plannedStep = state.steps.find((x) => x.status === 'planned')
  const anything = lessonsRead + recordsDone + exercisesDone + stepsTaken + state.moods.length + state.journal.length > 0

  return (
    <>
      <Typography variant="h1">{name ? `Take a quiet moment, ${name}` : 'Take a quiet moment'}</Typography>
      <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>Move at your own pace. Nothing here is timed or graded.</Typography>
      <Box sx={{ mt: 2 }}>
        <PrivateNote />
      </Box>

      <Card sx={{ mt: 4, bgcolor: tokens.surfaceLowest }}>
        <CardContent sx={{ p: { xs: 3, md: 4 }, '&:last-child': { pb: { xs: 3, md: 4 } } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, alignItems: 'center' }}>
            <Eyebrow>{s.eyebrow}</Eyebrow>
            <Typography component="span" sx={{ fontFamily: mono, fontSize: '0.8125rem', color: 'text.secondary', whiteSpace: 'nowrap' }}>
              about {s.minutes} min
            </Typography>
          </Box>
          <Typography variant="h2" sx={{ mt: 1.5 }}>
            {s.title}
          </Typography>
          <Typography sx={{ mt: 1, color: 'text.secondary' }}>{s.text}</Typography>
          <Box sx={{ mt: 3, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5 }}>
            <Button component={Link} href={s.href} variant="contained" size="large" endIcon={<ArrowForward />}>
              {s.action}
            </Button>
            <Button component={Link} href="/exercises/grounding" variant="outlined" size="large">
              Try 5-4-3-2-1 grounding
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Card sx={{ mt: 2, bgcolor: tokens.surfaceLow }}>
        <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
          <Eyebrow>Optional check-in</Eyebrow>
          <Typography variant="h2" sx={{ mt: 1, fontSize: '1.25rem' }}>
            How are you feeling right now?
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
            A note to yourself. It is never used as a diagnosis.
          </Typography>
          <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {QUICK_FEELINGS.map((f) => (
              <Chip
                key={f}
                label={f}
                component={Link}
                href={`/mood?feeling=${encodeURIComponent(f)}`}
                clickable
                variant="outlined"
                sx={{ bgcolor: tokens.surfaceLowest, borderColor: tokens.outline, px: 0.5 }}
              />
            ))}
            <Chip label="Something else" component={Link} href="/mood" clickable variant="outlined" sx={{ bgcolor: tokens.surfaceLowest, borderColor: tokens.outline, px: 0.5 }} />
          </Box>
        </CardContent>
      </Card>

      {plannedStep && (
        <Card sx={{ mt: 2 }}>
          <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
            <Eyebrow>A step you planned</Eyebrow>
            <Typography sx={{ mt: 1, fontWeight: 700, overflowWrap: 'anywhere' }}>{plannedStep.what}</Typography>
            {plannedStep.when && (
              <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
                {plannedStep.when}
              </Typography>
            )}
            <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
              Whenever it has happened, or has not, you can look back on it. There is no deadline.
            </Typography>
            <Button component={Link} href="/steps" variant="outlined" sx={{ mt: 2 }}>
              Open small steps
            </Button>
          </CardContent>
        </Card>
      )}

      <Box sx={{ mt: 5, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 2 }}>
        <Typography variant="h2">Tools</Typography>
        <MuiLink component={Link} href="/tools" variant="body2">
          See all tools
        </MuiLink>
      </Box>
      <Box sx={{ mt: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
        {SHORTCUTS.map((c) => (
          <Card key={c.href}>
            <CardActionArea component={Link} href={c.href} sx={{ p: 2.5, height: '100%' }}>
              <Typography variant="h3">{c.title}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {c.text} · about {c.minutes} min
              </Typography>
            </CardActionArea>
          </Card>
        ))}
      </Box>

      {anything && (
        <>
          <Typography variant="h2" sx={{ mt: 5 }}>
            Your practice so far
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
            A plain record of what you have tried. It says nothing about how well you are doing.
          </Typography>
          <Box component="dl" sx={{ mt: 2, mb: 0, display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' }, gap: 1.5 }}>
            {[
              { label: 'Lessons read', value: `${lessonsRead} of ${LESSONS.length}` },
              { label: 'Thought records', value: String(recordsDone) },
              { label: 'Exercises done', value: String(exercisesDone) },
              { label: 'Small steps taken', value: String(stepsTaken) },
              { label: 'Journal entries', value: String(state.journal.length) },
            ].map((x) => (
              <Box key={x.label} sx={{ border: `1px solid ${tokens.outlineVariant}`, borderRadius: '16px', p: 2, bgcolor: tokens.surfaceLowest }}>
                <Typography component="dt" variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                  {x.label}
                </Typography>
                <Typography component="dd" sx={{ m: 0, fontFamily: mono, fontWeight: 500, fontSize: '1.125rem' }}>
                  {x.value}
                </Typography>
              </Box>
            ))}
          </Box>
        </>
      )}
    </>
  )
}
