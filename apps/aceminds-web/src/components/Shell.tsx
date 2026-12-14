'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import { Link, useNavigate } from '../lib/router'
import { usePathname } from 'next/navigation'
import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Typography,
} from '@mui/material'
import AccountCircle from '@mui/icons-material/AccountCircle'
import DashboardIcon from '@mui/icons-material/SpaceDashboard'
import InsightsIcon from '@mui/icons-material/Insights'
import MenuBookIcon from '@mui/icons-material/MenuBook'
import TimerIcon from '@mui/icons-material/Timer'
import { useAuth } from '../lib/auth'
import { EXAM_TYPES, getExam } from '../lib/store'
import { identify, initAnalytics, trackPageview } from '../lib/analytics'
import { initMonitoring, setMonitoringUser } from '../lib/monitoring'
import { landing } from '../lib/supabase'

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

const APP_NAV = [
  { to: '/dashboard', label: 'Dashboard', short: 'Home', icon: DashboardIcon },
  { to: '/practice', label: 'Practice', short: 'Practice', icon: MenuBookIcon },
  { to: '/mock', label: 'Mock exam', short: 'Mock', icon: TimerIcon },
  { to: '/progress', label: 'Progress', short: 'Progress', icon: InsightsIcon },
] as const

/** Routes where a fixed tab bar would cover exam controls or distract from a single task. */
const NO_TAB_BAR = ['/mock', '/onboarding']

/** Signed-in app screens: no marketing footer there (the tab bar owns the bottom edge). */
const APP_ROUTES = ['/dashboard', '/practice', '/mock', '/progress', '/mistakes', '/results', '/settings', '/upgrade', '/onboarding', '/admin']

export function Shell({ children }: { children?: React.ReactNode }) {
  const location = usePathname() ?? '/'
  const { profile, logout, isAdmin, recovery } = useAuth()
  const navigate = useNavigate()
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)

  const isActive = (pathname: string) => location === pathname || location.startsWith(`${pathname}/`)
  const onboarded = Boolean(profile?.examType)
  const showTabBar = onboarded && !NO_TAB_BAR.some((p) => isActive(p))
  const activeTab = APP_NAV.find((i) => isActive(i.to))?.to ?? false

  // Optional, env-gated telemetry (both are no-ops until their keys are configured).
  useEffect(() => {
    initMonitoring()
    initAnalytics()
  }, [])
  useEffect(() => {
    trackPageview(location)
  }, [location])
  const userId = profile?.id ?? null
  useEffect(() => {
    identify(userId)
    setMonitoringUser(userId)
  }, [userId])

  // An emailed link can land on any page when the project's redirect settings fall back to
  // the site root. Take the visitor to the screen that finishes what the link started.
  useEffect(() => {
    if (recovery && location !== '/reset') navigate('/reset', { replace: true })
    else if (landing.error && location === '/') navigate('/login', { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recovery, location])

  const go = (to: string) => {
    setMenuAnchor(null)
    navigate(to)
  }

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
        component="a"
        href="#main-content"
        sx={{
          position: 'absolute',
          left: 8,
          top: -60,
          zIndex: 10,
          px: 2,
          py: 1,
          borderRadius: 2,
          bgcolor: 'primary.main',
          color: 'white',
          fontWeight: 700,
          textDecoration: 'none',
          '&:focus': { top: 8 },
        }}
      >
        Skip to content
      </Box>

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
          gap={{ xs: 1, sm: 2 }}
          sx={{ px: { xs: 2, sm: 3 }, py: 1.2, maxWidth: 1160, mx: 'auto', width: '100%' }}
        >
          <Stack
            component={Link}
            to={profile ? (onboarded ? '/dashboard' : '/onboarding') : '/'}
            direction="row"
            alignItems="center"
            gap={1.2}
            aria-label="AceMinds home"
            sx={{ flexShrink: 0, textDecoration: 'none', color: 'inherit' }}
          >
            <Logo />
            <Typography
              component="span"
              sx={{
                fontWeight: 900,
                letterSpacing: '-0.03em',
                fontSize: 18,
                fontFamily: 'var(--font-fraunces), Georgia, serif',
              }}
            >
              AceMinds
            </Typography>
          </Stack>

          {profile ? (
            <Stack
              component="nav"
              aria-label="Main"
              direction="row"
              alignItems="center"
              gap={0.5}
              sx={{ flex: 1, display: { xs: 'none', md: 'flex' } }}
            >
              {onboarded &&
                APP_NAV.map((item) => (
                  <Button
                    key={item.to}
                    component={Link}
                    to={item.to}
                    aria-current={isActive(item.to) ? 'page' : undefined}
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
            <Stack
              component="nav"
              aria-label="Exams"
              direction="row"
              gap={0.75}
              sx={{ flex: 1, justifyContent: 'center', display: { xs: 'none', md: 'flex' } }}
            >
              {EXAM_TYPES.map((exam) => {
                const href = `/topics/${exam.slug}`
                return (
                  <Button
                    key={exam.id}
                    component={Link}
                    to={href}
                    aria-current={isActive(href) ? 'page' : undefined}
                    sx={{
                      color: isActive(href) ? 'primary.main' : 'text.secondary',
                      fontWeight: isActive(href) ? 700 : 500,
                      borderRadius: 2,
                      px: 1.4,
                    }}
                  >
                    {exam.label.replace(/ (UTME|SSCE)$/, '')}
                  </Button>
                )
              })}
            </Stack>
          )}

          <Stack
            direction="row"
            alignItems="center"
            gap={{ xs: 0.5, sm: 1.25 }}
            sx={{ flexShrink: 0, ml: 'auto' }}
          >
            {profile ? (
              <>
                {onboarded && (
                  <Chip
                    label={getExam(profile.examType).label}
                    size="small"
                    color="primary"
                    variant="outlined"
                    className="chip-fade-in"
                  />
                )}
                <IconButton
                  aria-label="Account menu"
                  aria-haspopup="menu"
                  aria-expanded={Boolean(menuAnchor)}
                  onClick={(e: MouseEvent<HTMLElement>) => setMenuAnchor(e.currentTarget)}
                  sx={{ color: 'text.secondary' }}
                >
                  <AccountCircle />
                </IconButton>
                <Menu
                  anchorEl={menuAnchor}
                  open={Boolean(menuAnchor)}
                  onClose={() => setMenuAnchor(null)}
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                  transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                  slotProps={{ paper: { sx: { minWidth: 220, borderRadius: 3, mt: 0.5 } } }}
                >
                  <Box sx={{ px: 2, py: 1 }}>
                    <Typography fontWeight={700} noWrap>
                      {profile.fullName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                      {profile.email}
                    </Typography>
                  </Box>
                  <Divider />
                  {onboarded && <MenuItem onClick={() => go('/upgrade')}>Plans &amp; upgrade</MenuItem>}
                  <MenuItem onClick={() => go('/settings')}>Settings</MenuItem>
                  {isAdmin && <MenuItem onClick={() => go('/admin')}>Question review (admin)</MenuItem>}
                  <MenuItem
                    onClick={() => {
                      setMenuAnchor(null)
                      void logout().finally(() => navigate('/'))
                    }}
                  >
                    Sign out
                  </MenuItem>
                </Menu>
              </>
            ) : (
              <>
                <Button
                  component={Link}
                  to="/login"
                  sx={{ color: 'text.secondary', fontWeight: 700, px: { xs: 1, sm: 2 }, minWidth: 0 }}
                >
                  Sign in
                </Button>
                <Button
                  component={Link}
                  to="/register"
                  variant="contained"
                  color="primary"
                  sx={{ fontWeight: 700, whiteSpace: 'nowrap', px: { xs: 1.5, sm: 2 } }}
                >
                  Get started
                </Button>
              </>
            )}
          </Stack>
        </Stack>
      </Box>

      <Box
        component="main"
        id="main-content"
        tabIndex={-1}
        sx={{
          flex: 1,
          outline: 'none',
          // Keep content clear of the fixed tab bar (and the iOS home indicator) on phones.
          pb: showTabBar ? { xs: 'calc(64px + env(safe-area-inset-bottom))', md: 0 } : 0,
        }}
      >
        {children}
      </Box>

      {!APP_ROUTES.some((p) => isActive(p)) && <Footer />}

      {showTabBar && (
        <Paper
          component="nav"
          aria-label="Main"
          elevation={8}
          square
          sx={{
            display: { xs: 'block', md: 'none' },
            position: 'fixed',
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 6,
            borderTop: '1px solid',
            borderColor: 'divider',
            pb: 'env(safe-area-inset-bottom)',
          }}
        >
          <BottomNavigation showLabels value={activeTab} onChange={(_e, to: string) => navigate(to)} sx={{ height: 64 }}>
            {APP_NAV.map((item) => (
              <BottomNavigationAction
                key={item.to}
                value={item.to}
                label={item.short}
                icon={<item.icon />}
                sx={{ minWidth: 0, '& .MuiBottomNavigationAction-label': { fontWeight: 700 } }}
              />
            ))}
          </BottomNavigation>
        </Paper>
      )}
    </Box>
  )
}

const FOOTER_LINKS = [
  { to: '/topics/jamb', label: 'JAMB' },
  { to: '/topics/waec', label: 'WAEC' },
  { to: '/topics/neco', label: 'NECO' },
  { to: '/topics/post-utme', label: 'Post-UTME' },
  { to: '/topics', label: 'All topics' },
  { to: '/#pricing', label: 'Pricing' },
  { to: '/sources', label: 'Sources & credits' },
  { to: '/terms', label: 'Terms' },
  { to: '/privacy', label: 'Privacy' },
]

export function Footer() {
  return (
    <Box component="footer" sx={{ borderTop: '1px solid', borderColor: 'divider', mt: 6 }}>
      <Box sx={{ px: { xs: 2, sm: 3 }, py: 3, maxWidth: 1160, mx: 'auto', width: '100%' }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems={{ sm: 'center' }}
          justifyContent="space-between"
          gap={1.5}
        >
          <Typography variant="caption" color="text.secondary">
            © {new Date().getFullYear()} AceMinds. CBT practice for JAMB, WAEC, NECO &amp; Post-UTME.
          </Typography>
          <Stack component="nav" aria-label="Footer" direction="row" gap={2} flexWrap="wrap">
            {FOOTER_LINKS.map((l) => (
              <Typography key={l.to} component={Link} to={l.to} variant="caption" color="text.secondary">
                {l.label}
              </Typography>
            ))}
            <Typography
              component="a"
              href="mailto:support@aceminds.name.ng"
              variant="caption"
              color="text.secondary"
            >
              Contact
            </Typography>
          </Stack>
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5, lineHeight: 1.6 }}>
          AceMinds is an independent study tool. It is not affiliated with, endorsed by or connected to JAMB, WAEC,
          NECO or any university. Exam names are the trademarks of their owners and are used only to describe what
          you can practise for.
        </Typography>
      </Box>
    </Box>
  )
}
