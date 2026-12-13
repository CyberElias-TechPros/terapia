'use client'

import { useState, type FormEvent } from 'react'
import { Alert, Box, Button, TextField, Typography } from '@mui/material'
import LockReset from '@mui/icons-material/LockReset'
import { Link, useNavigate } from '../lib/router'
import { toAuthError, useAuth } from '../lib/auth'
import { landing } from '../lib/supabase'
import { homeFor } from '../lib/nav'
import { AuthLayout } from './Login'
import { GRADIENTS } from '../theme'

type Msg = { kind: 'success' | 'error' | 'info'; text: string }

/**
 * Forgot-password flow.
 *   request  — ask for a reset email
 *   sent     — the email is on its way (the form is done; offer a resend)
 *   confirm  — arrived from the emailed link: choose a new password
 *   signedIn — already signed in without a reset link: the password is changed in Settings
 */
export default function Reset() {
  const navigate = useNavigate()
  const { profile, loading, recovery, demoMode, requestPasswordReset, changePassword } = useAuth()
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [msg, setMsg] = useState<Msg | null>(
    landing.error
      ? { kind: 'error', text: 'That reset link has expired or was already used. Enter your email to get a new one.' }
      : null,
  )
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const mode: 'request' | 'sent' | 'confirm' | 'signedIn' | 'waiting' =
    done || (recovery && profile)
      ? 'confirm'
      : recovery
        ? 'waiting'
        : profile && !loading
          ? 'signedIn'
          : sentTo
            ? 'sent'
            : 'request'

  async function requestReset(e?: FormEvent) {
    e?.preventDefault()
    const target = (sentTo || email).trim()
    if (!target) return
    setBusy(true)
    setMsg(null)
    try {
      await requestPasswordReset(target)
      setMsg(sentTo ? { kind: 'success', text: 'Sent again. Use the newest email — older links stop working.' } : null)
      setSentTo(target)
    } catch (err) {
      setMsg({ kind: demoMode ? 'info' : 'error', text: toAuthError(err).message })
    } finally {
      setBusy(false)
    }
  }

  async function confirmPassword(e: FormEvent) {
    e.preventDefault()
    setMsg(null)
    if (password.length < 8) {
      setMsg({ kind: 'error', text: 'Password must be at least 8 characters.' })
      return
    }
    if (password !== password2) {
      setMsg({ kind: 'error', text: 'Passwords do not match.' })
      return
    }
    setBusy(true)
    try {
      const next = profile ? homeFor(profile) : '/dashboard'
      setDone(true)
      await changePassword(password)
      setMsg({ kind: 'success', text: 'Password updated — taking you in…' })
      setTimeout(() => navigate(next, { replace: true }), 900)
    } catch (err) {
      setDone(false)
      const authErr = toAuthError(err)
      setMsg({
        kind: 'error',
        text:
          authErr.code === 'no_session'
            ? 'This reset link is no longer valid. Go back and ask for a new one.'
            : authErr.message,
      })
    } finally {
      setBusy(false)
    }
  }

  const titles: Record<typeof mode, [string, string]> = {
    request: ['Forgot your password?', 'Enter your email and we will send you a reset link.'],
    sent: ['Check your email', 'The reset link is on its way.'],
    confirm: ['Set a new password', 'Choose a strong password for your account.'],
    waiting: ['Set a new password', 'Opening your reset link…'],
    signedIn: ['You are signed in', 'Change your password from Settings.'],
  }

  return (
    <AuthLayout
      title={titles[mode][0]}
      subtitle={titles[mode][1]}
      footer={
        mode === 'signedIn' || mode === 'confirm' ? null : (
          <Typography variant="body2" color="text.secondary">
            Remembered it? <Link to="/login" style={{ fontWeight: 700 }}>Back to login</Link>
          </Typography>
        )
      }
    >
      <Box sx={{ display: 'grid', gap: 2.5, maxWidth: 420 }}>
        {msg && <Alert severity={msg.kind} role={msg.kind === 'error' ? 'alert' : 'status'}>{msg.text}</Alert>}
        <Box sx={{ display: 'grid', placeItems: 'center', mb: 1 }}>
          <Box sx={{ width: 56, height: 56, borderRadius: 3, background: GRADIENTS.primary, display: 'grid', placeItems: 'center' }}>
            <LockReset sx={{ color: 'white', fontSize: 30 }} />
          </Box>
        </Box>

        {mode === 'request' && (
          <Box component="form" onSubmit={requestReset} sx={{ display: 'grid', gap: 2.5 }}>
            <TextField
              label="Email address" type="email" required fullWidth
              value={email} onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <Button type="submit" variant="contained" size="large" disabled={busy}>
              {busy ? 'Sending…' : 'Send reset link'}
            </Button>
          </Box>
        )}

        {mode === 'sent' && (
          <Box sx={{ display: 'grid', gap: 2 }}>
            <Alert severity="success">
              If an account exists for <b>{sentTo}</b>, a reset link is on its way. Open it on this device to choose
              a new password.
            </Alert>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
              Nothing after a few minutes? Check your spam folder, make sure the address is the one you registered
              with, or send the link again.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <Button variant="contained" onClick={() => void requestReset()} disabled={busy}>
                {busy ? 'Sending…' : 'Send it again'}
              </Button>
              <Button
                variant="outlined"
                onClick={() => {
                  setSentTo('')
                  setMsg(null)
                }}
              >
                Use a different email
              </Button>
            </Box>
          </Box>
        )}

        {mode === 'waiting' && (
          <Typography color="text.secondary" textAlign="center" role="status">
            {loading ? 'One moment…' : 'This reset link could not be opened. Go back to login and ask for a new one.'}
          </Typography>
        )}

        {mode === 'confirm' && (
          <Box component="form" onSubmit={confirmPassword} sx={{ display: 'grid', gap: 2.5 }}>
            <TextField
              label="New password" type="password" required fullWidth
              value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password" helperText="At least 8 characters."
            />
            <TextField
              label="Confirm new password" type="password" required fullWidth
              value={password2} onChange={(e) => setPassword2(e.target.value)}
              autoComplete="new-password"
            />
            <Button type="submit" variant="contained" size="large" disabled={busy || done}>
              {busy ? 'Updating…' : 'Set password'}
            </Button>
          </Box>
        )}

        {mode === 'signedIn' && profile && (
          <Box sx={{ display: 'grid', gap: 2 }}>
            <Typography color="text.secondary" sx={{ lineHeight: 1.7 }}>
              You are signed in as <b>{profile.email}</b>. You can choose a new password in Settings without an
              email link.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <Button component={Link} to="/settings" variant="contained">
                Open Settings
              </Button>
              <Button component={Link} to={homeFor(profile)} variant="outlined">
                Back to the app
              </Button>
            </Box>
          </Box>
        )}
      </Box>
    </AuthLayout>
  )
}
