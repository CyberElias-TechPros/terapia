'use client'

import { Alert, Box, Button, Chip, LinearProgress, Link as MuiLink, TextField, Typography } from '@mui/material'
import PersonAddAlt from '@mui/icons-material/PersonAddAlt'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from '../lib/router'
import { useAuth } from '../lib/auth'
import { AuthLayout } from './Login'
import { track } from '../lib/analytics'

function passwordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0
  if (pw.length >= 8) score++
  if (pw.length >= 12) score++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++
  if (/\d/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong', 'Excellent']
  const colors = ['#dc2626', '#dc2626', '#d97706', '#d97706', '#059669', '#059669']
  return { score, label: labels[score], color: colors[score] }
}

export default function Register() {
  const { register, demoMode } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [confirmEmail, setConfirmEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState('')
  const strength = useMemo(() => passwordStrength(password), [password])

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const form = new FormData(e.currentTarget)
    const fullName = String(form.get('fullName'))
    const email = String(form.get('email'))
    const confirm = String(form.get('confirm'))
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const { needsEmailConfirmation } = await register(fullName, email, password)
      track('signup', { needs_email_confirmation: needsEmailConfirmation })
      if (needsEmailConfirmation) {
        // Email confirmation is switched on for the project: there is no session yet.
        setConfirmEmail(email)
        return
      }
      navigate('/onboarding')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Create your free account"
      subtitle={demoMode ? 'Stored in this browser only — nothing leaves your device' : 'Less than a minute to your first practice'}
      footer={
        <Typography variant="body2">
          Already registered?{' '}
          <MuiLink component={Link} to="/login" fontWeight={700}>
            Log in
          </MuiLink>
        </Typography>
      }
    >
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {confirmEmail && (
        <Alert severity="success" sx={{ mb: 2 }}>
          Almost there — we sent a confirmation link to <b>{confirmEmail}</b>. Open it, then{' '}
          <MuiLink component={Link} to="/login" fontWeight={700}>
            log in
          </MuiLink>{' '}
          to finish setting up.
        </Alert>
      )}
      <Box component="form" onSubmit={onSubmit} sx={{ display: 'grid', gap: 2.2 }}>
        <TextField name="fullName" label="Full name" required fullWidth autoComplete="name" />
        <TextField name="email" label="Email address" type="email" required fullWidth autoComplete="email" />
        <Box>
          <TextField
            name="password"
            label="Password"
            type="password"
            required
            fullWidth
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {password.length > 0 && (
            <Box sx={{ mt: 1 }}>
              <LinearProgress
                variant="determinate"
                value={(strength.score / 5) * 100}
                sx={{
                  height: 6,
                  borderRadius: 999,
                  bgcolor: 'grey.200',
                  '& .MuiLinearProgress-bar': { borderRadius: 999, bgcolor: strength.color },
                }}
              />
              <Typography variant="caption" sx={{ color: strength.color, fontWeight: 700 }}>
                {strength.label}
              </Typography>
            </Box>
          )}
        </Box>
        <TextField name="confirm" label="Confirm password" type="password" required fullWidth autoComplete="new-password" />
        <Button type="submit" variant="contained" size="large" disabled={busy} fullWidth startIcon={<PersonAddAlt />}>
          {busy ? 'Creating account…' : 'Register free'}
        </Button>
        <Chip label="No card required · Free plan forever" variant="outlined" color="primary" sx={{ justifyContent: 'center' }} />
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', lineHeight: 1.6 }}>
          By registering you agree to our{' '}
          <MuiLink component={Link} to="/terms">Terms</MuiLink> and{' '}
          <MuiLink component={Link} to="/privacy">Privacy Policy</MuiLink>. If you are under 18, please
          register with the knowledge and consent of a parent or guardian.
        </Typography>
      </Box>
    </AuthLayout>
  )
}
