'use client'

import { useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, Checkbox, FormControlLabel, TextField, Typography } from '@mui/material'
import LockOutlined from '@mui/icons-material/LockOutlined'
import { MIN_PASSCODE_LENGTH } from '../lib/vault'
import { changePasscode, lockAvailable, lockNow, removePasscode, setPasscode, useLockStatus } from '../lib/store'

type Mode = 'idle' | 'set' | 'change' | 'remove'

function PasscodeField({ label, value, onChange, autoComplete, helperText, inputRef }: { label: string; value: string; onChange: (v: string) => void; autoComplete: string; helperText?: string; inputRef?: React.Ref<HTMLInputElement> }) {
  return (
    <TextField
      label={label}
      type="password"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      fullWidth
      sx={{ mt: 2 }}
      autoComplete={autoComplete}
      helperText={helperText}
      inputRef={inputRef}
      inputProps={{ maxLength: 200, autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false }}
    />
  )
}

/**
 * Settings → Passcode lock. For a phone or computer that other people also use.
 * The honest limits are said here, before the person relies on it: a forgotten passcode
 * cannot be reset, and a short one can be guessed by someone determined.
 */
export function PasscodeSettings() {
  const lock = useLockStatus()
  const [available, setAvailable] = useState(true)
  const [mode, setMode] = useState<Mode>('idle')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [understood, setUnderstood] = useState(false)
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState('')
  const first = useRef<HTMLInputElement>(null)

  useEffect(() => setAvailable(lockAvailable()), [])
  useEffect(() => {
    if (mode !== 'idle') first.current?.focus()
  }, [mode])

  const open = (m: Mode) => {
    setMode(m)
    setCurrent('')
    setNext('')
    setAgain('')
    setUnderstood(false)
    setProblem('')
    setDone('')
  }

  const checkNew = (): string => {
    if (next.length < MIN_PASSCODE_LENGTH) return `Use at least ${MIN_PASSCODE_LENGTH} characters. Letters, numbers and spaces are all fine.`
    if (next !== again) return 'The two passcodes are not the same. Type them again.'
    if (!understood) return 'Tick the box to say you understand that a forgotten passcode cannot be reset.'
    return ''
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    const fault = mode === 'remove' ? '' : checkNew()
    if (fault) {
      setProblem(fault)
      return
    }
    setBusy(true)
    setProblem('')
    try {
      if (mode === 'set') {
        await setPasscode(next)
        setDone('The lock is on. Terapia will ask for your passcode each time it is opened.')
      } else if (mode === 'change') {
        if (!(await changePasscode(current, next))) {
          setProblem('The current passcode is not right.')
          setBusy(false)
          return
        }
        setDone('Your passcode has been changed.')
      } else if (mode === 'remove') {
        if (!(await removePasscode(current))) {
          setProblem('That passcode is not right.')
          setBusy(false)
          return
        }
        setDone('The lock is off. Your notes are no longer sealed.')
      }
      setMode('idle')
    } catch {
      setProblem('The lock could not be changed, and nothing was altered. This browser may be short of space.')
    }
    setBusy(false)
  }

  if (!available) {
    return <Typography sx={{ color: 'text.secondary' }}>This browser cannot lock your notes with a passcode. On a shared device, use &ldquo;Delete everything&rdquo; below when you finish.</Typography>
  }

  const on = lock === 'unlocked'

  return (
    <>
      <Typography>
        {on
          ? 'The lock is on. Your notes are sealed, and Terapia asks for your passcode each time it is opened and after it has been out of sight for five minutes.'
          : 'If other people use this device, you can seal your notes behind a passcode. Terapia will then ask for it each time it is opened. Crisis support, grounding and breathing never ask for it.'}
      </Typography>

      {mode === 'idle' && (
        <Box sx={{ mt: 2.5, display: 'flex', gap: 1.5, flexDirection: { xs: 'column', sm: 'row' }, flexWrap: 'wrap' }}>
          {on ? (
            <>
              <Button onClick={lockNow} variant="contained" size="large" startIcon={<LockOutlined />}>
                Lock now
              </Button>
              <Button onClick={() => open('change')} variant="outlined" size="large">
                Change passcode
              </Button>
              <Button onClick={() => open('remove')} variant="outlined" size="large">
                Turn off the lock
              </Button>
            </>
          ) : (
            <Button onClick={() => open('set')} variant="outlined" size="large" startIcon={<LockOutlined />}>
              Set a passcode
            </Button>
          )}
        </Box>
      )}

      {mode !== 'idle' && (
        <Box component="form" onSubmit={submit} noValidate sx={{ mt: 1 }} aria-label={mode === 'set' ? 'Set a passcode' : mode === 'change' ? 'Change passcode' : 'Turn off the lock'}>
          {mode !== 'set' && <PasscodeField label="Current passcode" value={current} onChange={setCurrent} autoComplete="current-password" inputRef={first} />}
          {mode !== 'remove' && (
            <>
              <PasscodeField
                label="New passcode"
                value={next}
                onChange={setNext}
                autoComplete="new-password"
                helperText={`At least ${MIN_PASSCODE_LENGTH} characters. A few words you will remember are stronger than a short number.`}
                inputRef={mode === 'set' ? first : undefined}
              />
              <PasscodeField label="New passcode, again" value={again} onChange={setAgain} autoComplete="new-password" />
              <Alert severity="warning" sx={{ mt: 2 }}>
                <strong>If you forget this passcode, nobody can open your notes.</strong> It is never sent to us, so we cannot reset it. The only way forward would be to delete everything on this
                device.
              </Alert>
              <FormControlLabel
                control={<Checkbox checked={understood} onChange={(e) => setUnderstood(e.target.checked)} />}
                label={<Typography variant="body2">I understand that a forgotten passcode cannot be reset.</Typography>}
                sx={{ mt: 1, alignItems: 'flex-start', '& .MuiFormControlLabel-label': { pt: 1.1 } }}
              />
            </>
          )}
          {problem && (
            <Alert severity="info" role="alert" sx={{ mt: 2 }}>
              {problem}
            </Alert>
          )}
          <Box sx={{ mt: 2.5, display: 'flex', gap: 1.5, flexDirection: { xs: 'column-reverse', sm: 'row' } }}>
            <Button onClick={() => open('idle')} variant="outlined" size="large" disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" size="large" disabled={busy}>
              {busy ? 'Working…' : mode === 'set' ? 'Turn on the lock' : mode === 'change' ? 'Change passcode' : 'Turn off the lock'}
            </Button>
          </Box>
        </Box>
      )}

      <Typography variant="caption" role="status" sx={{ display: 'block', mt: 1.5, color: 'text.secondary', minHeight: 20 }}>
        {done}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        The lock keeps out someone who picks up this device. It is not proof against a person with technical skill, a copy of the browser&rsquo;s files and time, unless the passcode is long. A
        file made with &ldquo;Download my data&rdquo; is not locked.
      </Typography>
    </>
  )
}
