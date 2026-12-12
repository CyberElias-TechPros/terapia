import { Box, Button, Chip, Container, IconButton, Toolbar, Typography } from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './lib/auth'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import Practice from './pages/Practice'
import MockExam from './pages/MockExam'
import Results from './pages/Results'
import Admin from './pages/Admin'
import Progress from './pages/Progress'
import Upgrade from './pages/Upgrade'
import Settings from './pages/Settings'
import Reset from './pages/Reset'
import Legal from './pages/Legal'

export function Logo({ dark = false, size = 22 }: { dark?: boolean; size?: number }) {
  return (
    <Typography
      component={Link}
      to="/"
      className="font-display"
      sx={{
        color: dark ? 'text.primary' : 'white',
        textDecoration: 'none',
        fontWeight: 700,
        fontSize: size,
        letterSpacing: -0.8,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
      }}
    >
      Ace
      <Box
        component="span"
        sx={{
          background: 'linear-gradient(135deg, #f59e0b, #f97316)',
          color: '#111827',
          px: 0.9,
          py: 0.1,
          borderRadius: 1.5,
          fontWeight: 800,
        }}
      >
        Minds
      </Box>
    </Typography>
  )
}

function Footer() {
  return (
    <Box sx={{ bgcolor: '#0b1220', color: '#94a3b8', mt: 8, pt: 6, pb: 4 }}>
      <Container maxWidth="lg">
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'space-between', mb: 4 }}>
          <Box sx={{ maxWidth: 340 }}>
            <Logo />
            <Typography variant="body2" sx={{ mt: 1.5, lineHeight: 1.7 }}>
              Nigerian CBT exam preparation — practice smarter, understand every mistake, walk into
              the hall calm and ready.
            </Typography>
          </Box>
          <Box>
            <Typography sx={{ color: 'white', fontWeight: 700, mb: 1.2 }}>Product</Typography>
            {[
              ['Practice', '/practice'],
              ['Mock exam', '/mock'],
              ['Pricing', '/#pricing'],
              ['How it works', '/#how'],
            ].map(([label, to]) => (
              <Typography
                key={label}
                component={Link}
                to={to}
                variant="body2"
                sx={{ display: 'block', mb: 0.8, color: '#94a3b8', textDecoration: 'none', '&:hover': { color: 'white' } }}
              >
                {label}
              </Typography>
            ))}
          </Box>
          <Box>
            <Typography sx={{ color: 'white', fontWeight: 700, mb: 1.2 }}>Account</Typography>
            {[
              ['Log in', '/login'],
              ['Register', '/register'],
              ['Dashboard', '/dashboard'],
              ['Pricing', '/upgrade'],
            ].map(([label, to]) => (
              <Typography
                key={label}
                component={Link}
                to={to}
                variant="body2"
                sx={{ display: 'block', mb: 0.8, color: '#94a3b8', textDecoration: 'none', '&:hover': { color: 'white' } }}
              >
                {label}
              </Typography>
            ))}
          </Box>
          <Box>
            <Typography sx={{ color: 'white', fontWeight: 700, mb: 1.2 }}>Legal</Typography>
            {[
              ['Terms of Service', '/terms'],
              ['Privacy Policy', '/privacy'],
            ].map(([label, to]) => (
              <Typography
                key={label}
                component={Link}
                to={to}
                variant="body2"
                sx={{ display: 'block', mb: 0.8, color: '#94a3b8', textDecoration: 'none', '&:hover': { color: 'white' } }}
              >
                {label}
              </Typography>
            ))}
          </Box>
        </Box>
        <Box sx={{ borderTop: '1px solid #1e293b', pt: 2.5, display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'space-between' }}>
          <Typography variant="caption">© {new Date().getFullYear()} AceMinds. Study smart.</Typography>
          <Typography variant="caption">
            Independent study tool — not affiliated with JAMB, WAEC or NECO.
          </Typography>
          <Typography variant="caption" sx={{ width: '100%', color: '#64748b' }}>
            Past-question data sources: ALOC Station · SmarTest · jambcbt-premium · okosodo (MIT). Exam
            content © their respective owners, used for study.
          </Typography>
        </Box>
      </Container>
    </Box>
  )
}

function Shell({ children }: { children?: ReactNode }) {
  const { profile, logout, demoMode } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const isHome = location.pathname === '/'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const navButtons = profile ? (
    <>
      <Button component={Link} to="/dashboard" sx={{ color: 'white' }}>
        Dashboard
      </Button>
      <Button component={Link} to="/practice" sx={{ color: 'white' }}>
        Practice
      </Button>
      <Button component={Link} to="/mock" sx={{ color: 'white' }}>
        Mock exam
      </Button>
      <Button component={Link} to="/progress" sx={{ color: 'white' }}>
        Progress
      </Button>
      <Button component={Link} to="/settings" sx={{ color: 'white' }}>
        Settings
      </Button>
      <Button component={Link} to="/upgrade" variant="contained" color="secondary" sx={{ ml: 0.5 }}>
        Upgrade
      </Button>
      <Button
        sx={{ color: 'white' }}
        onClick={async () => {
          await logout()
          navigate('/')
        }}
      >
        Log out
      </Button>
    </>
  ) : (
    <>
      <Button component={Link} to="/login" sx={{ color: 'white' }}>
        Log in
      </Button>
      <Button component={Link} to="/register" variant="contained" color="secondary">
        Get started free
      </Button>
    </>
  )

  return (
    <>
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          bgcolor: isHome && !scrolled ? 'transparent' : 'rgba(11,18,32,.82)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: scrolled ? '1px solid rgba(255,255,255,.08)' : '1px solid transparent',
          transition: 'background-color .25s ease, border-color .25s ease',
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: 1, py: 1.25, minHeight: 64 }}>
            <Logo />
            {demoMode && (
              <Chip
                size="small"
                label="Demo mode"
                sx={{ bgcolor: 'rgba(245,158,11,.18)', color: '#fbbf24', border: '1px solid rgba(245,158,11,.4)', height: 24 }}
              />
            )}
            <Box sx={{ flexGrow: 1 }} />
            <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 0.5, alignItems: 'center' }}>{navButtons}</Box>
            <IconButton
              className="md-hidden"
              onClick={() => setMenuOpen((m) => !m)}
              sx={{ display: { xs: 'inline-flex', md: 'none' }, color: 'white' }}
              aria-label="Menu"
            >
              <MenuIcon />
            </IconButton>
          </Toolbar>
          {menuOpen && (
            <Box sx={{ display: { xs: 'flex', md: 'none' }, flexDirection: 'column', gap: 1, pb: 2 }}>
              {navButtons}
            </Box>
          )}
        </Container>
      </Box>
      <Box component="main" sx={{ minHeight: 'calc(100vh - 64px)' }}>
        {children ?? <Outlet />}
      </Box>
      {isHome && <Footer />}
    </>
  )
}

/** Route guard. `requireOnboarding` also forces onboarding before app screens. */
function RequireProfile({ children, requireOnboarding = false }: { children?: ReactNode; requireOnboarding?: boolean }) {
  const { profile, loading } = useAuth()
  if (loading) return null
  if (!profile) return <Navigate to="/login" replace />
  if (requireOnboarding && !profile.examType) return <Navigate to="/onboarding" replace />
  return <Shell>{children ?? <Outlet />}</Shell>
}

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>
      <Route element={<RequireProfile />}>
        <Route path="/onboarding" element={<Onboarding />} />
      </Route>
      <Route element={<RequireProfile requireOnboarding />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/practice" element={<Practice />} />
        <Route path="/mock" element={<MockExam />} />
        <Route path="/results/:id" element={<Results />} />
        <Route path="/progress" element={<Progress />} />
      </Route>
      <Route element={<RequireProfile />}>
        <Route path="/upgrade" element={<Upgrade />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/admin" element={<Admin />} />
      </Route>
      <Route element={<Shell />}>
        <Route path="/reset" element={<Reset />} />
        <Route path="/terms" element={<Legal which="terms" />} />
        <Route path="/privacy" element={<Legal which="privacy" />} />
      </Route>
      <Route
        path="*"
        element={
          <Shell>
            <Container sx={{ py: 10, textAlign: 'center' }}>
              <Typography variant="h3" className="font-display" sx={{ fontWeight: 700 }}>
                404 — question not found
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                This page skipped too many classes.
              </Typography>
              <Button component={Link} to="/" variant="contained" sx={{ mt: 3 }}>
                Back to home
              </Button>
            </Container>
          </Shell>
        }
      />
    </Routes>
  )
}
