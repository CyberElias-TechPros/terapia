import { createTheme, type Shadows } from '@mui/material/styles'

// Elevation ramp: soft, layered shadows for a premium feel.
const ELEVATION_SHADOWS = Array(25).fill('0 24px 60px -24px rgba(15,23,42,.28)') as Shadows
ELEVATION_SHADOWS[0] = 'none'
ELEVATION_SHADOWS[1] = '0 1px 2px rgba(15,23,42,.06)'
ELEVATION_SHADOWS[2] = '0 4px 12px -4px rgba(15,23,42,.10)'
ELEVATION_SHADOWS[3] = '0 10px 30px -12px rgba(15,23,42,.16)'
ELEVATION_SHADOWS[4] = '0 16px 40px -16px rgba(15,23,42,.22)'

export const GRADIENTS = {
  primary: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
  primaryHover: 'linear-gradient(135deg, #1d4ed8 0%, #4338ca 100%)',
  amber: 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)',
  success: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
  danger: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
  hero:
    'radial-gradient(1100px 550px at 15% -10%, rgba(37,99,235,.55) 0%, transparent 60%),' +
    'radial-gradient(900px 500px at 95% 5%, rgba(79,70,229,.5) 0%, transparent 55%),' +
    'radial-gradient(700px 400px at 60% 110%, rgba(245,158,11,.18) 0%, transparent 60%),' +
    'linear-gradient(180deg, #0b1220 0%, #0f172a 100%)',
  band: 'linear-gradient(120deg, #1d4ed8 0%, #4f46e5 55%, #7c3aed 100%)',
  cardSheen: 'linear-gradient(160deg, rgba(255,255,255,.9) 0%, rgba(241,245,249,.75) 100%)',
} as const

export const FONT_DISPLAY = '"Space Grotesk", "Inter", sans-serif'

export const SHADOWS = {
  soft: '0 10px 40px -12px rgba(15, 23, 42, 0.18)',
  lift: '0 24px 60px -20px rgba(37, 99, 235, 0.35)',
  amber: '0 18px 45px -15px rgba(245, 158, 11, 0.45)',
} as const

// AceMinds design system: confident, energetic, high-density exam tool.
export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#2563eb', dark: '#1e3a8a', light: '#60a5fa', contrastText: '#fff' },
    secondary: { main: '#f59e0b', dark: '#d97706', contrastText: '#111827' },
    success: { main: '#059669', light: '#d1fae5' },
    error: { main: '#dc2626', light: '#fee2e2' },
    warning: { main: '#d97706' },
    background: { default: '#f6f8fc', paper: '#ffffff' },
    text: { primary: '#0f172a', secondary: '#475569' },
    grey: { 100: '#f1f5f9', 200: '#e2e8f0', 300: '#cbd5e1', 400: '#94a3b8', 700: '#334155', 900: '#0f172a' },
  },
  typography: {
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    h1: { fontFamily: FONT_DISPLAY, fontWeight: 700, letterSpacing: -1.5 },
    h2: { fontFamily: FONT_DISPLAY, fontWeight: 700, letterSpacing: -1 },
    h3: { fontFamily: FONT_DISPLAY, fontWeight: 700, letterSpacing: -0.5 },
    h4: { fontFamily: FONT_DISPLAY, fontWeight: 700, letterSpacing: -0.5 },
    h5: { fontFamily: FONT_DISPLAY, fontWeight: 600 },
    h6: { fontFamily: FONT_DISPLAY, fontWeight: 600 },
    subtitle1: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 700, fontFamily: FONT_DISPLAY },
    overline: { fontWeight: 700, letterSpacing: 2.4 },
  },
  shape: { borderRadius: 16 },
  shadows: ELEVATION_SHADOWS,
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 999,
          paddingInline: 22,
          paddingBlock: 10,
          fontSize: 15,
          transition: 'transform .15s ease, box-shadow .2s ease, filter .2s ease',
          '&:active': { transform: 'scale(.97)' },
        },
        containedPrimary: {
          backgroundImage: GRADIENTS.primary,
          '&:hover': { backgroundImage: GRADIENTS.primaryHover, filter: 'brightness(1.05)' },
        },
        containedSecondary: {
          backgroundImage: GRADIENTS.amber,
          boxShadow: SHADOWS.amber,
          '&:hover': { backgroundImage: GRADIENTS.amber, filter: 'brightness(1.06)' },
        },
        outlined: { borderWidth: 2, '&:hover': { borderWidth: 2 } },
        sizeLarge: { paddingInline: 34, paddingBlock: 14, fontSize: 16.5 },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 22,
          border: '1px solid rgba(148,163,184,.25)',
          boxShadow: '0 10px 40px -16px rgba(15,23,42,.16)',
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: { root: { borderRadius: 999, fontWeight: 600 } },
    },
    MuiOutlinedInput: {
      styleOverrides: { root: { borderRadius: 14, background: '#fff' } },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { height: 10, borderRadius: 999, backgroundColor: '#e2e8f0' },
        bar: { borderRadius: 999, backgroundImage: GRADIENTS.primary },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 16, fontWeight: 500, alignItems: 'center' },
        standardSuccess: { backgroundImage: 'linear-gradient(135deg, #ecfdf5, #d1fae5)' },
        standardInfo: { backgroundImage: 'linear-gradient(135deg, #eff6ff, #dbeafe)' },
        standardError: { backgroundImage: 'linear-gradient(135deg, #fef2f2, #fee2e2)' },
      },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 24 } } },
    MuiTextField: { defaultProps: { variant: 'outlined' } },
  },
})
