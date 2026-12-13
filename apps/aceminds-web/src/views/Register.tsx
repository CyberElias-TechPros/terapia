'use client'

import { Alert, Box, Button, Chip, LinearProgress, Link as MuiLink, TextField, Typography } from '@mui/material'
import PersonAddAlt from '@mui/icons-material/PersonAddAlt'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from '../lib/router'
import { toAuthError, useAuth } from '../lib/auth'
import { homeFor } from '../lib/nav'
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
  const { register, demoMode, profile, loading, resendConfirmation } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [userExists, setUserExists] = useState(false)
  const [confirmEmail, setConfirmEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState('')
  const [resent, setResent] = useState<'idle' | 'sending' | 'sent'>('idle')
  const strength = useMemo(() => passwordStrength(password), [password])

  // Signed in (just registered, or already had a session): go to setup or the dashboard.
  useEffect(() => {
    if (!loading && profile) navigate(homeFor(profile), { replace: true })
  }, [loading, profile, navigate])

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setUserExists(false)
    const form = new FormData(e.currentTarget)
    const fullName = String(form.get('fullName')).trim()
    const email = String(form.get('email')).trim()
    const confirm = String(form.get('confirm'))
    if (fullName.length < 2) {
      setError('Enter your full name.')
      return
    }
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
      // Email confirmation is switched on for the project: there is no session yet.
      if (needsEmailConfirmation) setConfirmEmail(email)
      // Otherwise the effect above takes the new learner to onboarding.
    } catch (err) {
      const authErr = toAuthError(err)
      setError(authErr.message)
      setUserExists(authErr.code === 'user_exists')
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    setResent('sending')
    setError('')
    try {
      await resendConfirmation(confirmEmail)
      setResent('sent')
    } catch (err) {
      setResent('idle')
      setError(toAuthError(err).message)
    }
  }

  const footer = (
    <Typography variant="body2">
      Already registered?{' '}
      <MuiLink component={Link} to="/login" fontWeight={700}>
        Log in
      </MuiLink>
    </Typography>
  )

  // The account exists and is waiting for the emailed link: the form has done its job.
  if (confirmEmail) {
    return (
      <AuthLayout title="Check your email" subtitle="One more step to finish creating your account" footer={footer}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} role="alert">
            {error}
          </Alert>
        )}
        <Alert severity="success" sx={{ mb: 2 }}>
          We sent a confirmation link to <b>{confirmEmail}</b>. Open it on this device and you will be signed in
          straight away.
        </Alert>
        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, mb: 2 }}>
          Nothing after a few minutes? Check your spam or promotions folder, or send the link again. If the address
          is wrong, go back and register with the right one.
        </Typography>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <Button variant="contained" onClick={() => void resend()} disabled={resent !== 'idle'}>
            {resent === 'sending' ? 'Sending…' : resent === 'sent' ? 'Link sent again' : 'Resend the link'}
          </Button>
          <Button
            variant="outlined"
            onClick={() => {
              setConfirmEmail('')
              setResent('idle')
              setError('')
            }}
          >
            Use a different email
          </Button>
        </Box>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Create your free account"
      subtitle={demoMode ? 'Stored in this browser only — nothing leaves your device' : 'Less than a minute to your first practice'}
      footer={footer}
    >
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          role="alert"
          action={
            userExists ? (
              <Button color="inherit" size="small" component={Link} to="/login">
                Log in
              </Button>
            ) : undefined
          }
        >
          {error}
        </Alert>
      )}
      <Box component="form" onSubmit={onSubmit} sx={{ display: 'grid', gap: 2.2 }}>
        <TextField name="fullName" label="Full name" required fullWidth autoComplete="name" inputProps={{ maxLength: 80 }} />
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
        <Button type="submit" variant="contained" size="large" disabled={busy || (!loading && Boolean(profile))} fullWidth startIcon={<PersonAddAlt />}>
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
