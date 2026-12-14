'use client'

import { Alert, Box, Button, Chip, Link as MuiLink, TextField, Typography } from '@mui/material'
import CheckCircle from '@mui/icons-material/CheckCircle'
import LockOutlined from '@mui/icons-material/LockOutlined'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from '../lib/router'
import { AuthError, toAuthError, useAuth } from '../lib/auth'
import { landing } from '../lib/supabase'
import { homeFor, queryParam } from '../lib/nav'
import { GRADIENTS } from '../theme'
import heroImg from '../assets/hero-cbt.webp'

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
  footer: React.ReactNode
}) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '46% 1fr' }, minHeight: 'calc(100vh - 64px)' }}>
      {/* Left brand panel */}
      <Box
        sx={{
          background: GRADIENTS.hero,
          color: 'white',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'center',
          p: 6,
          position: 'relative',
          overflow: 'hidden',
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: 0,
            backgroundImage: 'radial-gradient(rgba(255,255,255,.08) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          },
        }}
      >
        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Typography variant="h4" component="p" className="font-display" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
            Prepare smarter.
            <br />
            Practice better.
            <br />
            <span className="gradient-text">Achieve more.</span>
          </Typography>
          <Box sx={{ display: 'grid', gap: 1.5, mt: 4, maxWidth: 380 }}>
            {['Real CBT exam format', 'Instant explanations on every question', 'Weak-topic analytics that guide you'].map((t) => (
              <Box key={t} sx={{ display: 'flex', gap: 1.2, alignItems: 'center' }}>
                <CheckCircle sx={{ color: '#34d399' }} />
                <Typography sx={{ color: '#cbd5e1', fontWeight: 600 }}>{t}</Typography>
              </Box>
            ))}
          </Box>
          <Box
            component="img"
            src={heroImg.src}
            alt=""
            sx={{
              mt: 5,
              borderRadius: 3,
              border: '1px solid rgba(255,255,255,.15)',
              boxShadow: '0 30px 70px -30px rgba(0,0,0,.7)',
              transform: 'rotate(-1.5deg)',
            }}
          />
        </Box>
      </Box>

      {/* Right form panel */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: { xs: 3, md: 6 }, bgcolor: 'background.default' }}>
        <Box sx={{ width: '100%', maxWidth: 460 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
            <Box sx={{ width: 44, height: 44, borderRadius: 2.5, background: GRADIENTS.primary, display: 'grid', placeItems: 'center' }}>
              <LockOutlined sx={{ color: 'white' }} />
            </Box>
            <Box>
              <Typography variant="h5" component="h1" className="font-display" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                {title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            </Box>
          </Box>
          {children}
          <Box sx={{ mt: 3, textAlign: 'center' }}>{footer}</Box>
        </Box>
      </Box>
    </Box>
  )
}

export default function Login() {
  const { login, demoMode, profile, loading, resendConfirmation } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [resending, setResending] = useState(false)

  // What brought the visitor here: a confirmed-email link, or a link Supabase rejected.
  useEffect(() => {
    if (landing.error) {
      setError(
        'That email link has expired or was already used. If you were confirming your email, enter it below and press “Resend link”. To reset your password, use “Forgot password?”.',
      )
    } else if (queryParam('confirmed')) {
      setNotice('Email confirmed. Log in to finish setting up.')
    } else if (queryParam('deleted')) {
      setNotice('Your account and study history have been deleted.')
    } else if (queryParam('next')) {
      setNotice('Log in to continue.')
    }
  }, [])

  // Already signed in (returning visitor, confirmation link, another tab): skip the form.
  useEffect(() => {
    if (!loading && profile) navigate(homeFor(profile, queryParam('next')), { replace: true })
  }, [loading, profile, navigate])

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setNotice('')
    setUnconfirmed(false)
    setBusy(true)
    const form = new FormData(e.currentTarget)
    try {
      // The effect above moves on once the profile is in place.
      await login(String(form.get('email')), String(form.get('password')))
    } catch (err) {
      const authErr = toAuthError(err)
      setError(authErr.message)
      setUnconfirmed(authErr.code === 'email_not_confirmed')
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    if (!email.trim()) {
      setError('Enter your email address above, then press resend.')
      return
    }
    setResending(true)
    setError('')
    try {
      await resendConfirmation(email)
      setUnconfirmed(false)
      setNotice(`We sent a new confirmation link to ${email.trim()}. Check your inbox and spam folder.`)
    } catch (err) {
      setError(err instanceof AuthError ? err.message : toAuthError(err).message)
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle={demoMode ? 'Demo mode — log in to your local account' : 'Log in to continue preparing'}
      footer={
        <Typography variant="body2">
          No account?{' '}
          <MuiLink component={Link} to="/register" fontWeight={700}>
            Register free
          </MuiLink>
        </Typography>
      }
    >
      {notice && !error && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {notice}
        </Alert>
      )}
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          role="alert"
          action={
            unconfirmed || landing.error ? (
              <Button color="inherit" size="small" onClick={() => void resend()} disabled={resending}>
                {resending ? 'Sending…' : 'Resend link'}
              </Button>
            ) : undefined
          }
        >
          {error}
        </Alert>
      )}
      <Box component="form" onSubmit={onSubmit} sx={{ display: 'grid', gap: 2.2 }}>
        <TextField
          name="email"
          label="Email address"
          type="email"
          required
          fullWidth
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField name="password" label="Password" type="password" required fullWidth autoComplete="current-password" />
        <Box sx={{ textAlign: 'right', mt: -1 }}>
          <MuiLink component={Link} to="/reset" variant="body2" fontWeight={700}>
            Forgot password?
          </MuiLink>
        </Box>
        <Button type="submit" variant="contained" size="large" disabled={busy || (!loading && Boolean(profile))} fullWidth>
          {busy || (!loading && profile) ? 'Logging in…' : 'Log in'}
        </Button>
        {demoMode && (
          <Chip
            icon={<CheckCircle />}
            label="Demo accounts stay in this browser only"
            variant="outlined"
            color="primary"
            sx={{ justifyContent: 'center' }}
          />
        )}
      </Box>
    </AuthLayout>
  )
}
