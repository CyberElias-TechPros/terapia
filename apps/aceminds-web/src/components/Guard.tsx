'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Box, Button, CircularProgress, Container, Typography } from '@mui/material'
import { useAuth } from '../lib/auth'
import { loginPathFor } from '../lib/nav'

type Props = {
  children: React.ReactNode
  requireOnboarding?: boolean
}

function Waiting({ label }: { label: string }) {
  return (
    <Box role="status" aria-live="polite" sx={{ display: 'grid', placeItems: 'center', gap: 2, py: 12, textAlign: 'center' }}>
      <CircularProgress size={32} />
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
    </Box>
  )
}

/** Client-only auth guard. Redirects happen in an effect via the Next router — never during render. */
export default function RequireProfile({ children, requireOnboarding = false }: Props) {
  const { profile, loading, loadError, reload, logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname() ?? '/'

  const signedOut = !loading && !profile && !loadError
  const needsSetup = !loading && Boolean(profile) && requireOnboarding && !profile?.examType

  useEffect(() => {
    if (signedOut) {
      // Come back to the screen the learner asked for once they have signed in.
      router.replace(loginPathFor(`${pathname}${window.location.search}`))
    } else if (needsSetup) {
      router.replace('/onboarding')
    }
  }, [signedOut, needsSetup, pathname, router])

  if (loading) return <Waiting label="Loading your account…" />

  if (!profile && loadError) {
    return (
      <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }} role="alert">
        <Typography variant="h5" component="h1" className="font-display" fontWeight={700}>
          We couldn&apos;t load your account
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.7 }}>
          {loadError} Your progress is safe.
        </Typography>
        <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center', flexWrap: 'wrap', mt: 3 }}>
          <Button variant="contained" onClick={() => void reload()}>
            Try again
          </Button>
          <Button variant="outlined" onClick={() => void logout().then(() => router.replace('/login'))}>
            Sign out
          </Button>
        </Box>
      </Container>
    )
  }

  if (!profile) return <Waiting label="Taking you to sign in…" />
  if (needsSetup) return <Waiting label="Setting up your account…" />
  return children
}
