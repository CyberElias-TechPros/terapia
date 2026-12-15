'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Box, Button, Container, IconButton, Typography } from '@mui/material'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import SupportOutlined from '@mui/icons-material/SupportOutlined'
import LockOutlined from '@mui/icons-material/LockOutlined'
import { tokens } from '../theme'
import { hasConsented, lockNow, useAppState, useLockStatus } from '../lib/store'
import { IS_LIVE } from '../lib/site'

const PUBLIC_PATHS = ['/', '/about', '/privacy', '/terms', '/help', '/crisis', '/welcome', '/offline']

export function Logo() {
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.svg" alt="" width={32} height={32} style={{ display: 'block', borderRadius: 8 }} />
      <Typography component="span" sx={{ fontFamily: 'var(--font-heading), Georgia, serif', fontWeight: 600, fontSize: '1.375rem', color: 'text.primary' }}>
        Terapia
      </Typography>
    </Box>
  )
}

/**
 * The bar at the top of every screen. Crisis support sits here so it is one tap away from
 * anywhere, signed up or not, and it is never hidden behind a menu.
 */
export function Header() {
  const pathname = usePathname() || '/'
  const state = useAppState()
  const lock = useLockStatus()
  // Someone with a passcode has been through the welcome steps, even while the notes are closed.
  const inside = lock === 'locked' || (state ? hasConsented(state) : false)
  const onPublicPage = PUBLIC_PATHS.includes(pathname)

  return (
    <Box component="header" className="no-print" sx={{ borderBottom: `1px solid ${tokens.outlineVariant}`, bgcolor: tokens.background, position: 'sticky', top: 0, zIndex: 1100 }}>
      <Container maxWidth="lg" sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 64, px: { xs: 2, sm: 3 } }}>
        <Box component={Link} href={inside ? '/today' : '/'} aria-label={inside ? 'Terapia, go to Today' : 'Terapia, home'} sx={{ textDecoration: 'none', display: 'inline-flex', mr: 'auto' }}>
          <Logo />
        </Box>

        {onPublicPage && (
          <Box component="nav" aria-label="About Terapia" sx={{ display: { xs: 'none', md: 'flex' }, gap: 0.5 }}>
            <Button component={Link} href="/about" color="inherit">
              What it is
            </Button>
            <Button component={Link} href="/privacy" color="inherit">
              Privacy
            </Button>
          </Box>
        )}

        <Button
          component={Link}
          href="/crisis"
          startIcon={<SupportOutlined />}
          sx={{ bgcolor: tokens.crisisContainer, color: tokens.onCrisisContainer, '&:hover': { bgcolor: '#FFC9C8' }, px: { xs: 1.5, sm: 2.5 }, whiteSpace: 'nowrap' }}
        >
          Crisis support
        </Button>

        {onPublicPage && pathname !== '/welcome' && (
          <Button component={Link} href={inside ? '/today' : '/welcome'} variant="contained" sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
            {inside ? 'Open Terapia' : 'Begin'}
          </Button>
        )}
        {!onPublicPage && lock === 'unlocked' && (
          <IconButton onClick={lockNow} aria-label="Lock my notes now" sx={{ color: 'text.primary', width: 48, height: 48, display: { xs: 'none', sm: 'inline-flex' } }}>
            <LockOutlined />
          </IconButton>
        )}
        {!onPublicPage && inside && lock !== 'locked' && (
          <IconButton component={Link} href="/settings" aria-label="Settings and privacy" sx={{ color: 'text.primary', width: 48, height: 48 }}>
            <SettingsOutlined />
          </IconButton>
        )}
      </Container>

      {!IS_LIVE && (
        <Box role="note" sx={{ bgcolor: tokens.surfaceHigh, borderTop: `1px solid ${tokens.outlineVariant}`, py: 0.75 }}>
          <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
            <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>
              <strong>Preview.</strong> This is a test copy of Terapia.
            </Typography>
          </Container>
        </Box>
      )}
    </Box>
  )
}
