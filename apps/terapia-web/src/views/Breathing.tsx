'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Box, Button, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { ExerciseFrame, useInside } from './ExerciseFrame'
import { mono, tokens } from '../theme'
import { completeExercise } from '../lib/store'

const IN = 4
const OUT = 6
const CYCLE = IN + OUT

export default function Breathing() {
  const inside = useInside()
  const [minutes, setMinutes] = useState(1)
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [finished, setFinished] = useState(false)
  // Restarting the animation from the beginning needs a fresh element.
  const [round, setRound] = useState(0)
  const done = useRef<HTMLParagraphElement>(null)
  const total = minutes * 60

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (running && elapsed >= total) {
      setRunning(false)
      setFinished(true)
      completeExercise('paced-breathing')
      window.setTimeout(() => done.current?.focus(), 0)
    }
  }, [elapsed, running, total])

  const inCycle = elapsed % CYCLE
  const breathingIn = inCycle < IN
  const left = breathingIn ? IN - inCycle : CYCLE - inCycle
  const started = elapsed > 0 || running

  const start = () => {
    setElapsed(0)
    setFinished(false)
    setRound((r) => r + 1)
    setRunning(true)
  }

  return (
    <ExerciseFrame eyebrow="Breathing · 1 to 3 min" title="Paced breathing">
      <Typography sx={{ mt: 2 }}>Breathe in gently for 4 counts and out slowly for 6. A longer out-breath tells the body it can settle.</Typography>
      <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary' }}>
        Breathe through your nose if you can. Do not hold your breath or force it. If you feel dizzy, stop and breathe normally.
      </Typography>

      <Box sx={{ mt: 4, display: 'grid', placeItems: 'center' }}>
        <Box sx={{ width: 220, height: 220, borderRadius: 9999, bgcolor: tokens.surfaceLow, border: `1px solid ${tokens.outlineVariant}`, display: 'grid', placeItems: 'center' }}>
          <Box
            key={round}
            aria-hidden
            sx={{
              width: 200,
              height: 200,
              borderRadius: 9999,
              bgcolor: tokens.secondaryContainer,
              transform: 'scale(0.62)',
              animation: started && !finished ? `terapia-breathe ${CYCLE}s ease-in-out infinite` : 'none',
              animationPlayState: running ? 'running' : 'paused',
              gridArea: '1 / 1',
            }}
          />
          <Box sx={{ gridArea: '1 / 1', textAlign: 'center', zIndex: 1 }}>
            <Typography component="p" aria-live="polite" sx={{ fontFamily: 'var(--font-heading), Georgia, serif', fontWeight: 600, fontSize: '1.375rem', color: tokens.onSecondaryContainer }}>
              {finished ? 'Well done' : !started ? 'Ready' : !running ? 'Paused' : breathingIn ? 'Breathe in' : 'Breathe out'}
            </Typography>
            {running && (
              <Typography component="p" aria-hidden sx={{ fontFamily: mono, fontSize: '1.125rem', color: tokens.onSecondaryContainer }}>
                {left}
              </Typography>
            )}
          </Box>
        </Box>
      </Box>

      {!started || finished ? (
        <>
          {finished && (
            <Typography ref={done} tabIndex={-1} sx={{ mt: 3, textAlign: 'center', outline: 'none' }}>
              That was {minutes} {minutes === 1 ? 'minute' : 'minutes'}. Let your breathing go back to its own pace.
            </Typography>
          )}
          <Typography sx={{ mt: 3, fontWeight: 700 }} id="length-label">
            How long?
          </Typography>
          <ToggleButtonGroup exclusive value={minutes} onChange={(_, v) => v && setMinutes(v)} aria-labelledby="length-label" sx={{ mt: 1 }} color="primary">
            {[1, 2, 3].map((m) => (
              <ToggleButton key={m} value={m} sx={{ px: 3, minHeight: 48, textTransform: 'none', fontWeight: 700 }}>
                {m} min
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <Button onClick={start} variant="contained" size="large" fullWidth sx={{ mt: 3 }}>
            {finished ? 'Go again' : 'Start'}
          </Button>
        </>
      ) : (
        <Box sx={{ mt: 4, display: 'flex', gap: 1.5, flexDirection: { xs: 'column', sm: 'row' } }}>
          <Button onClick={() => setRunning((r) => !r)} variant="contained" size="large" sx={{ flexGrow: 1 }}>
            {running ? 'Pause' : 'Carry on'}
          </Button>
          <Button onClick={() => { setRunning(false); setElapsed(0) }} variant="outlined" size="large">
            Stop
          </Button>
        </Box>
      )}

      <Box sx={{ mt: 3, display: 'grid', gap: 1.5 }}>
        <Button component={Link} href="/exercises/grounding" variant="outlined" size="large">
          Try 5-4-3-2-1 grounding
        </Button>
        {finished && (
          <Button component={Link} href={inside ? '/today' : '/'} variant="outlined" size="large">
            {inside ? 'Back to Today' : 'Done'}
          </Button>
        )}
      </Box>
      <Typography variant="body2" sx={{ mt: 3, color: 'text.secondary' }}>
        Feeling unsafe? <Link href="/crisis">Open crisis support</Link>.
      </Typography>
    </ExerciseFrame>
  )
}
