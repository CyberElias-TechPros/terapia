'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Box, Button, ButtonBase, LinearProgress, Typography } from '@mui/material'
import Check from '@mui/icons-material/Check'
import { ExerciseFrame, useInside } from './ExerciseFrame'
import { tokens } from '../theme'
import { completeExercise } from '../lib/store'

const SENSES = [
  { count: 5, sense: 'see', prompt: 'Look around. Find five things you can see.', hint: 'Name each one quietly: its colour, its shape, where it is.' },
  { count: 4, sense: 'touch', prompt: 'Find four things you can feel.', hint: 'Your feet on the floor, the chair under you, cloth on your skin, the air.' },
  { count: 3, sense: 'hear', prompt: 'Listen for three things you can hear.', hint: 'Near or far: a fan, a generator, voices, your own breath.' },
  { count: 2, sense: 'smell', prompt: 'Notice two things you can smell.', hint: 'If nothing comes, think of two smells you like.' },
  { count: 1, sense: 'taste', prompt: 'Notice one thing you can taste.', hint: 'Or take a sip of water and notice how it feels.' },
]

export default function Grounding() {
  const inside = useInside()
  // -1 is the introduction, 0 to 4 the senses, 5 the end.
  const [step, setStep] = useState(-1)
  const [found, setFound] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const counted = useRef(false)

  useEffect(() => {
    if (step >= 0) heading.current?.focus()
    if (step === SENSES.length && !counted.current) {
      counted.current = true
      completeExercise('grounding-54321')
    }
  }, [step])

  const go = (to: number) => {
    setFound(0)
    setStep(to)
  }

  const current = SENSES[step]

  return (
    <ExerciseFrame eyebrow="Grounding · about 5 min" title="5-4-3-2-1 grounding">
      {step === -1 && (
        <>
          <Typography sx={{ mt: 2 }}>
            When worry or panic rises, this brings your attention back to where you are, one sense at a time. The aim is not to feel calm at once. It is to feel anchored.
          </Typography>
          <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>
            Go slowly. Nothing you do here is saved. If it makes you feel worse, stop. You can leave at any point.
          </Typography>
          <Button onClick={() => go(0)} variant="contained" size="large" fullWidth sx={{ mt: 3 }}>
            Begin
          </Button>
        </>
      )}

      {current && (
        <>
          <LinearProgress variant="determinate" value={((step + 1) / SENSES.length) * 100} aria-label={`Part ${step + 1} of ${SENSES.length}`} sx={{ mt: 3, height: 6, borderRadius: 9999, bgcolor: tokens.surfaceHigh }} />
          <Typography variant="h2" ref={heading} tabIndex={-1} sx={{ mt: 3, outline: 'none' }}>
            {current.prompt}
          </Typography>
          <Typography sx={{ mt: 1, color: 'text.secondary' }}>{current.hint}</Typography>

          <Typography variant="body2" sx={{ mt: 3, fontWeight: 700 }} id="tap-label">
            Tap a circle each time you find one (optional)
          </Typography>
          <Box role="group" aria-labelledby="tap-label" sx={{ mt: 1.5, display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            {Array.from({ length: current.count }, (_, i) => {
              const done = i < found
              return (
                <ButtonBase
                  key={i}
                  onClick={() => setFound(done && i === found - 1 ? i : i + 1)}
                  aria-pressed={done}
                  aria-label={`Thing ${i + 1} I can ${current.sense}`}
                  sx={{
                    width: 56,
                    height: 56,
                    borderRadius: 9999,
                    border: `2px solid ${done ? tokens.primary : tokens.outline}`,
                    bgcolor: done ? tokens.primary : tokens.surfaceLowest,
                    color: done ? '#fff' : 'text.secondary',
                    fontWeight: 700,
                    fontSize: '1.125rem',
                    transition: 'background-color 280ms ease-out, border-color 280ms ease-out',
                  }}
                >
                  {done ? <Check /> : i + 1}
                </ButtonBase>
              )
            })}
          </Box>
          <Typography variant="body2" role="status" sx={{ mt: 1.5, color: 'text.secondary', minHeight: 24 }}>
            {found > 0 ? `${found} of ${current.count}` : ''}
          </Typography>

          <Box sx={{ mt: 3, display: 'flex', gap: 1.5, flexDirection: { xs: 'column-reverse', sm: 'row' } }}>
            <Button onClick={() => go(step - 1)} variant="outlined" size="large">
              Back
            </Button>
            <Button onClick={() => go(step + 1)} variant="contained" size="large" sx={{ flexGrow: 1 }}>
              {step === SENSES.length - 1 ? 'Finish' : 'Next'}
            </Button>
          </Box>
        </>
      )}

      {step === SENSES.length && (
        <>
          <Typography variant="h2" ref={heading} tabIndex={-1} sx={{ mt: 3, outline: 'none' }}>
            You are here, in this moment.
          </Typography>
          <Typography sx={{ mt: 1.5 }}>Take one slow breath. Notice whether anything has shifted, even slightly. If not, that is all right too. You can go round again.</Typography>
          <Box sx={{ mt: 3, display: 'grid', gap: 1.5 }}>
            <Button onClick={() => { counted.current = false; go(0) }} variant="outlined" size="large">
              Go round again
            </Button>
            <Button component={Link} href="/exercises/breathing" variant="outlined" size="large">
              Try paced breathing
            </Button>
            <Button component={Link} href={inside ? '/today' : '/'} variant="contained" size="large">
              {inside ? 'Back to Today' : 'Done'}
            </Button>
          </Box>
          <Typography variant="body2" sx={{ mt: 3, color: 'text.secondary' }}>
            Still feeling unsafe? <Link href="/crisis">Open crisis support</Link>.
          </Typography>
        </>
      )}
    </ExerciseFrame>
  )
}
