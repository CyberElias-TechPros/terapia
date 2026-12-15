'use client'

import { useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, Container, Link as MuiLink, TextField, Typography } from '@mui/material'
import LockOutlined from '@mui/icons-material/LockOutlined'
import { ConfirmDialog } from './ConfirmDialog'
import { tokens } from '../theme'
import { deleteEverything, unlock } from '../lib/store'
import { forgetThisDevice } from '../lib/offline'

/**
 * Shown in place of every private screen while the notes are sealed. Crisis support, the
 * lessons' public pages, grounding and breathing stay open without the passcode: a person in
 * distress must never have to remember a passcode to reach help.
 */
export function LockScreen() {
  const [passcode, setPasscode] = useState('')
  const [busy, setBusy] = useState(false)
  const [wrong, setWrong] = useState(false)
  const [forgot, setForgot] = useState(false)
  const [asking, setAsking] = useState(false)
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    field.current?.focus()
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!passcode || busy) return
    setBusy(true)
    setWrong(false)
    const opened = await unlock(passcode)
    // On success this screen is replaced by the page the person asked for.
    if (!opened) {
      setBusy(false)
      setWrong(true)
      setPasscode('')
      field.current?.focus()
    }
  }

  const wipe = async () => {
    deleteEverything()
    await forgetThisDevice()
    window.location.replace('/')
  }

  return (
    <Box component="main" id="main">
      <Container maxWidth="xs" sx={{ px: { xs: 2.5, sm: 3 }, pt: { xs: 5, md: 9 } }}>
        <Box sx={{ width: 56, height: 56, borderRadius: '50%', bgcolor: tokens.secondaryContainer, color: tokens.onSecondaryContainer, display: 'grid', placeItems: 'center' }}>
          <LockOutlined />
        </Box>
        <Typography variant="h1" sx={{ mt: 2 }}>
          Your notes are locked
        </Typography>
        <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>Enter your passcode to open them. Crisis support, at the top of the screen, never needs it.</Typography>

        <Box component="form" onSubmit={submit} sx={{ mt: 3 }} noValidate>
          <TextField
            label="Passcode"
            type="password"
            value={passcode}
            onChange={(e) => {
              setPasscode(e.target.value)
              setWrong(false)
            }}
            fullWidth
            autoComplete="current-password"
            inputRef={field}
            inputProps={{ maxLength: 200, autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false }}
            disabled={busy}
          />
          {wrong && (
            <Alert severity="warning" role="alert" sx={{ mt: 2 }}>
              That passcode did not open your notes. Check it and try again.
            </Alert>
          )}
          <Button type="submit" variant="contained" size="large" fullWidth sx={{ mt: 2 }} disabled={busy || !passcode}>
            {busy ? 'Opening…' : 'Unlock'}
          </Button>
        </Box>

        <Box sx={{ mt: 4 }}>
          <MuiLink component="button" type="button" onClick={() => setForgot((v) => !v)} aria-expanded={forgot} sx={{ font: 'inherit' }}>
            Forgotten your passcode?
          </MuiLink>
          {forgot && (
            <Box sx={{ mt: 1.5, p: 2.5, borderRadius: '16px', bgcolor: tokens.surfaceLow }}>
              <Typography variant="body2">
                Nobody can open these notes without the passcode, and that includes us: it was never sent anywhere, so there is no way to reset it. You can keep trying, or delete everything on
                this device and start again.
              </Typography>
              <Button onClick={() => setAsking(true)} variant="outlined" color="error" sx={{ mt: 2 }}>
                Delete everything and start again
              </Button>
            </Box>
          )}
        </Box>
      </Container>

      <ConfirmDialog
        open={asking}
        title="Delete everything?"
        text="This removes every note, your settings, your agreement and the passcode from this device. There is no copy anywhere else, so it cannot be undone."
        confirmLabel="Delete everything"
        onClose={() => setAsking(false)}
        onConfirm={wipe}
      />
    </Box>
  )
}
