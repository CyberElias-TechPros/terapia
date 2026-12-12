'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Alert, Box, Button, TextField, Typography } from '@mui/material'
import LockReset from '@mui/icons-material/LockReset'
import { Link, useNavigate } from '../lib/router'
import { supabase } from '../lib/supabase'
import { AuthLayout } from './Login'
import { GRADIENTS } from '../theme'

/** Forgot-password flow: request a reset email, then set a new password
 *  (the emailed link lands back here with a recovery session). */
export default function Reset() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'request' | 'confirm'>('request')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [msg, setMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setMode('confirm')
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setMode('confirm')
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  async function requestReset(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const { error } = await supabase!.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset`,
    })
    setBusy(false)
    setMsg(error
      ? { kind: 'error', text: error.message }
      : { kind: 'success', text: 'Check your email — we sent a reset link.' })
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
    const { error } = await supabase!.auth.updateUser({ password })
    setBusy(false)
    if (error) setMsg({ kind: 'error', text: error.message })
    else {
      setMsg({ kind: 'success', text: 'Password updated — taking you in…' })
      setTimeout(() => navigate('/dashboard'), 900)
    }
  }

  return (
    <AuthLayout
      title={mode === 'request' ? 'Forgot your password?' : 'Set a new password'}
      subtitle={mode === 'request'
        ? 'Enter your email and we will send you a reset link.'
        : 'Choose a strong password for your account.'}
      footer={
        <Typography variant="body2" color="text.secondary">
          Remembered it? <Link to="/login" style={{ fontWeight: 700 }}>Back to login</Link>
        </Typography>
      }
    >
      <Box sx={{ display: 'grid', gap: 2.5, maxWidth: 420 }}>
        {msg && <Alert severity={msg.kind}>{msg.text}</Alert>}
        <Box sx={{ display: 'grid', placeItems: 'center', mb: 1 }}>
          <Box sx={{ width: 56, height: 56, borderRadius: 3, background: GRADIENTS.primary, display: 'grid', placeItems: 'center' }}>
            <LockReset sx={{ color: 'white', fontSize: 30 }} />
          </Box>
        </Box>
        {mode === 'request' ? (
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
        ) : (
          <Box component="form" onSubmit={confirmPassword} sx={{ display: 'grid', gap: 2.5 }}>
            <TextField
              label="New password" type="password" required fullWidth
              value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
            <TextField
              label="Confirm new password" type="password" required fullWidth
              value={password2} onChange={(e) => setPassword2(e.target.value)}
              autoComplete="new-password"
            />
            <Button type="submit" variant="contained" size="large" disabled={busy}>
              {busy ? 'Updating…' : 'Set password'}
            </Button>
          </Box>
        )}
      </Box>
    </AuthLayout>
  )
}
