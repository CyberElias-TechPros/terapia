'use client'

import { Link, useNavigate } from '../lib/router'
import { usePathname } from 'next/navigation'
import { Box, Button, Chip, Stack, Typography } from '@mui/material'
import { useAuth } from '../lib/auth'

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" aria-label="AceMinds">
      <defs>
        <linearGradient id="amGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22356f" />
          <stop offset="1" stopColor="#2357d3" />
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="30" fill="url(#amGrad)" />
      <text
        x="64"
        y="88"
        fontSize="72"
        fontWeight="700"
        textAnchor="middle"
        fill="#fff"
        fontFamily="Arial, sans-serif"
      >
        A
      </text>
    </svg>
  )
}

export function Shell({ children }: { children?: React.ReactNode }) {
  const location = usePathname() ?? '/'
  const { profile, logout } = useAuth()
  const navigate = useNavigate()

  const items = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/practice', label: 'Practice' },
    { to: '/mock', label: 'Mock exam' },
    { to: '/progress', label: 'Progress' },
  ]
  const isActive = (pathname: string) => location === pathname || location.startsWith(`${pathname}/`)

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
        color: 'text.primary',
      }}
    >
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 5,
          backdropFilter: 'blur(14px)',
          background: (theme) => `${theme.palette.background.default}dd`,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          gap={2}
          sx={{ px: { xs: 2, sm: 3 }, py: 1.4, maxWidth: 1160, mx: 'auto', width: '100%' }}
        >
          <Stack direction="row" alignItems="center" gap={1.2} sx={{ flexShrink: 0 }}>
            <Logo />
            <Typography
              sx={{
                fontWeight: 900,
                letterSpacing: '-0.03em',
                fontSize: 18,
                fontFamily: 'Fraunces, Georgia, serif',
              }}
            >
              AceMinds
            </Typography>
          </Stack>

          {profile ? (
            <Stack direction="row" alignItems="center" gap={0.5} sx={{ flex: 1, display: { xs: 'none', sm: 'flex' } }}>
              {items.map((item) => (
                <Button
                  key={item.to}
                  onClick={() => navigate(item.to)}
                  sx={{
                    color: isActive(item.to) ? 'primary.main' : 'text.secondary',
                    fontWeight: isActive(item.to) ? 700 : 500,
                    borderRadius: 2,
                    px: 1.4,
                  }}
                >
                  {item.label}
                </Button>
              ))}
            </Stack>
          ) : (
            <Stack direction="row" gap={0.75} sx={{ flex: 1, justifyContent: 'center', display: { xs: 'none', md: 'flex' } }}>
              {[
                { label: 'JAMB', href: '/topics/jamb' },
                { label: 'WAEC', href: '/topics/waec' },
                { label: 'NECO', href: '/topics/neco' },
                { label: 'Post-UTME', href: '/topics/post-utme' },
              ].map((exam) => (
                <Button
                  key={exam.label}
                  component={Link}
                  to={exam.href}
                  sx={{
                    color: isActive(exam.href) ? 'primary.main' : 'text.secondary',
                    fontWeight: isActive(exam.href) ? 700 : 500,
                    borderRadius: 2,
                    px: 1.4,
                  }}
                >
                  {exam.label}
                </Button>
              ))}
            </Stack>
          )}

          <Stack direction="row" alignItems="center" gap={1.25} sx={{ flexShrink: 0 }}>
            {profile ? (
              <>
                <Chip
                  label={profile.examType || 'JAMB'}
                  size="small"
                  color="primary"
                  variant="outlined"
                  className="chip-fade-in"
                />
                <Button onClick={() => navigate('/settings')} sx={{ color: 'text.secondary', fontWeight: 700 }}>
                  Settings
                </Button>
                <Button onClick={() => logout()} sx={{ color: 'text.secondary', fontWeight: 700 }}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Button component={Link} to="/login" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                  Sign in
                </Button>
                <Button component={Link} to="/register" variant="contained" color="primary" sx={{ fontWeight: 700 }}>
                  Get started
                </Button>
              </>
            )}
          </Stack>
        </Stack>
      </Box>

      <Box component="main" sx={{ flex: 1 }}>
        {children}
      </Box>
    </Box>
  )
}

export function Footer() {
  return (
    <Box component="footer" sx={{ borderTop: '1px solid', borderColor: 'divider', mt: 8 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ sm: 'center' }}
        justifyContent="space-between"
        gap={1.5}
        sx={{ px: { xs: 2, sm: 3 }, py: 3, maxWidth: 1160, mx: 'auto', width: '100%' }}
      >
        <Typography variant="caption" color="text.secondary">
          © {new Date().getFullYear()} AceMinds. CBT practice for JAMB, WAEC, NECO & Post-UTME.
        </Typography>
        <Stack direction="row" gap={2}>
          <Typography component={Link} to="/terms" variant="caption" color="text.secondary">
            Terms
          </Typography>
          <Typography component={Link} to="/privacy" variant="caption" color="text.secondary">
            Privacy
          </Typography>
        </Stack>
      </Stack>
    </Box>
  )
}
