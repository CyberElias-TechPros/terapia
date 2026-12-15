'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Alert, Box, Button, Card, CardContent, Checkbox, Container, FormControlLabel, Link as MuiLink, TextField, Typography } from '@mui/material'
import { ChipPicker, Eyebrow } from '../components/bits'
import { CONSENT_VERSION } from '../lib/site'
import { grantConsents, hasConsented, saveProfile, useAppState, useLockStatus, useStorageWorks } from '../lib/store'
import { queryParam, safeNext } from '../lib/url'

const FOCUS = ['Worry or anxiety', 'Low mood', 'Stress', 'Exam or work pressure', 'Sleep', 'Confidence', 'Just curious']

const AGREEMENTS = [
  { key: 'age', label: 'I am 18 or older.' },
  { key: 'limits', label: 'I understand that Terapia is educational self-help. It is not therapy, not a diagnosis and not an emergency service.' },
  { key: 'storage', label: 'I agree to Terapia keeping what I write in this browser, on this device.' },
] as const

export default function Welcome() {
  const router = useRouter()
  const state = useAppState()
  const storageWorks = useStorageWorks()
  const lock = useLockStatus()
  const [step, setStep] = useState(0)
  const [ticked, setTicked] = useState<Record<string, boolean>>({})
  const [missing, setMissing] = useState(false)
  const [name, setName] = useState('')
  const [focus, setFocus] = useState<string[]>([])
  const checkedOnce = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)

  // Someone who has already been through these steps goes straight in.
  useEffect(() => {
    if (!state || checkedOnce.current) return
    checkedOnce.current = true
    // Notes under a passcode belong to someone who has already agreed: go to the lock screen.
    if (lock === 'locked' || hasConsented(state)) router.replace(safeNext(queryParam('next')))
  }, [state, lock, router])

  // Each step is a new screen for a screen reader: move to its heading.
  useEffect(() => {
    if (step > 0) heading.current?.focus()
  }, [step])

  const agree = () => {
    if (!AGREEMENTS.every((a) => ticked[a.key])) {
      setMissing(true)
      return
    }
    grantConsents(CONSENT_VERSION)
    setStep(2)
  }

  const finish = (keep: boolean) => {
    if (keep) saveProfile({ displayName: name.trim().slice(0, 40), focus })
    router.replace(safeNext(queryParam('next')))
  }

  return (
    <Box component="main" id="main">
      <Container maxWidth="sm" sx={{ px: { xs: 2.5, sm: 3 }, pt: { xs: 4, md: 7 } }}>
        <Eyebrow>Step {step + 1} of 3</Eyebrow>

        {step === 0 && (
          <>
            <Typography variant="h1" sx={{ mt: 1 }} ref={heading} tabIndex={-1}>
              Before you begin
            </Typography>
            <Typography sx={{ mt: 2, color: 'text.secondary' }}>Two minutes, so you know what to expect.</Typography>
            <Card sx={{ mt: 3 }}>
              <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
                <Typography variant="h2" sx={{ fontSize: '1.25rem' }}>
                  Terapia can
                </Typography>
                <Box component="ul" sx={{ mt: 1.5, mb: 0, pl: 2.5, display: 'grid', gap: 1 }}>
                  <li>Teach practical CBT skills in short lessons, each with a passage of Scripture. Terapia is Christian.</li>
                  <li>Guide you through a thought record, grounding and breathing.</li>
                  <li>Keep a private mood check-in and journal, if you want them.</li>
                </Box>
                <Typography variant="h2" sx={{ fontSize: '1.25rem', mt: 3 }}>
                  Terapia cannot
                </Typography>
                <Box component="ul" sx={{ mt: 1.5, mb: 0, pl: 2.5, display: 'grid', gap: 1 }}>
                  <li>Replace a doctor, psychologist, counsellor or pastor.</li>
                  <li>Diagnose anything, or advise on medicine.</li>
                  <li>Respond in an emergency. Nobody watches this app in real time.</li>
                </Box>
              </CardContent>
            </Card>
            <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>
              If you are in danger or thinking of harming yourself, please go to{' '}
              <MuiLink component={Link} href="/crisis">
                crisis support
              </MuiLink>{' '}
              now.
            </Typography>
            <Button variant="contained" size="large" fullWidth sx={{ mt: 3 }} onClick={() => setStep(1)}>
              Continue
            </Button>
          </>
        )}

        {step === 1 && (
          <>
            <Typography variant="h1" sx={{ mt: 1 }} ref={heading} tabIndex={-1}>
              Your privacy and your agreement
            </Typography>
            <Typography sx={{ mt: 2 }}>
              What you write is kept only in this browser, on this device. It is not sent to us. There is no account, so we cannot read your notes or recover them.
            </Typography>
            <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary' }}>
              Anyone who can use this browser on this device can open them, unless you set a passcode in Settings. You can download or delete everything there at any time.{' '}
              <MuiLink component={Link} href="/privacy">
                Read the privacy page
              </MuiLink>
              .
            </Typography>

            {!storageWorks && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                This browser is not letting Terapia save anything, which often happens in a private window. You can carry on, but your notes will be gone when you close the page.
              </Alert>
            )}

            <Box component="fieldset" sx={{ border: 0, p: 0, m: 0, mt: 3, display: 'grid', gap: 1 }}>
              <Typography component="legend" sx={{ fontWeight: 700, mb: 1, p: 0 }}>
                Please tick all three to continue
              </Typography>
              {AGREEMENTS.map((a) => (
                <FormControlLabel
                  key={a.key}
                  sx={{ alignItems: 'flex-start', m: 0, gap: 0.5 }}
                  control={
                    <Checkbox
                      checked={Boolean(ticked[a.key])}
                      onChange={(e) => {
                        setTicked((t) => ({ ...t, [a.key]: e.target.checked }))
                        setMissing(false)
                      }}
                      sx={{ mt: -0.75 }}
                    />
                  }
                  label={<Typography variant="body2">{a.label}</Typography>}
                />
              ))}
            </Box>

            {missing && (
              <Alert severity="info" role="alert" sx={{ mt: 2 }}>
                Please tick all three boxes to continue. If you are under 18, Terapia is not designed for you yet. A parent, guardian or school counsellor is a good person to talk to, and{' '}
                <MuiLink component={Link} href="/crisis">
                  crisis support
                </MuiLink>{' '}
                is open to everyone.
              </Alert>
            )}

            <Box sx={{ mt: 3, display: 'flex', gap: 1.5, flexDirection: { xs: 'column-reverse', sm: 'row' } }}>
              <Button variant="outlined" size="large" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button variant="contained" size="large" sx={{ flexGrow: 1 }} onClick={agree}>
                Agree and continue
              </Button>
            </Box>
          </>
        )}

        {step === 2 && (
          <>
            <Typography variant="h1" sx={{ mt: 1 }} ref={heading} tabIndex={-1}>
              A little about you, if you like
            </Typography>
            <Typography sx={{ mt: 2, color: 'text.secondary' }}>Both questions are optional. They only change the greeting and the order of suggestions.</Typography>

            <TextField
              label="Name or nickname (optional)"
              helperText="What Terapia should call you."
              value={name}
              onChange={(e) => setName(e.target.value)}
              fullWidth
              sx={{ mt: 3 }}
              autoComplete="off"
              inputProps={{ maxLength: 40 }}
            />

            <Typography sx={{ fontWeight: 700, mt: 3, mb: 1.5 }} id="focus-label">
              What brings you here? (optional)
            </Typography>
            <ChipPicker label="What brings you here?" options={FOCUS} value={focus} onChange={setFocus} multiple />

            <Box sx={{ mt: 4, display: 'flex', gap: 1.5, flexDirection: { xs: 'column-reverse', sm: 'row' } }}>
              <Button variant="outlined" size="large" onClick={() => finish(false)}>
                Skip
              </Button>
              <Button variant="contained" size="large" sx={{ flexGrow: 1 }} onClick={() => finish(true)}>
                Go to Today
              </Button>
            </Box>
          </>
        )}
      </Container>
    </Box>
  )
}
