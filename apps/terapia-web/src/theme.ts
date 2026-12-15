'use client'

import { createTheme } from '@mui/material/styles'

/**
 * "Terapia Sanctuary" tokens (terapia/terapia_design_system.md): botanical green on warm
 * stone, rosewood kept for crisis support only, soft borders instead of shadows, slow motion.
 */
export const tokens = {
  primary: '#0F5238',
  primaryContainer: '#2D6A4F',
  secondaryContainer: '#CFE9D8',
  onSecondaryContainer: '#1F352A',
  crisis: '#713638',
  crisisContainer: '#FFDAD9',
  onCrisisContainer: '#541F22',
  background: '#F8FAF6',
  surfaceLowest: '#FFFFFF',
  surfaceLow: '#F2F4F0',
  surface: '#ECEEEA',
  surfaceHigh: '#E7E9E5',
  onSurface: '#191C1A',
  onSurfaceVariant: '#404943',
  outline: '#707973',
  outlineVariant: '#BFC9C1',
}

const heading = 'var(--font-heading), Georgia, "Times New Roman", serif'
const body = 'var(--font-body), system-ui, -apple-system, "Segoe UI", sans-serif'
export const mono = 'var(--font-mono), ui-monospace, "SFMono-Regular", Menlo, monospace'

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: tokens.primary, light: tokens.primaryContainer, dark: '#0A3D29', contrastText: '#FFFFFF' },
    secondary: { main: '#4C6357', contrastText: '#FFFFFF' },
    error: { main: '#BA1A1A' },
    background: { default: tokens.background, paper: tokens.surfaceLowest },
    text: { primary: tokens.onSurface, secondary: tokens.onSurfaceVariant },
    divider: tokens.outlineVariant,
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: body,
    h1: { fontFamily: heading, fontWeight: 600, fontSize: '1.75rem', lineHeight: 1.29, letterSpacing: '-0.25px', '@media (min-width:900px)': { fontSize: '2.25rem', lineHeight: 1.22 } },
    h2: { fontFamily: heading, fontWeight: 600, fontSize: '1.375rem', lineHeight: 1.36, '@media (min-width:900px)': { fontSize: '1.625rem', lineHeight: 1.31 } },
    h3: { fontFamily: body, fontWeight: 700, fontSize: '1.125rem', lineHeight: 1.44 },
    h4: { fontFamily: body, fontWeight: 700, fontSize: '1rem', lineHeight: 1.5 },
    body1: { fontSize: '1.0625rem', lineHeight: 1.65 },
    body2: { fontSize: '0.9375rem', lineHeight: 1.6, letterSpacing: '0.1px' },
    caption: { fontSize: '0.8125rem', lineHeight: 1.54, letterSpacing: '0.1px' },
    button: { fontWeight: 700, fontSize: '0.9375rem', textTransform: 'none', letterSpacing: '0.1px' },
    overline: { fontFamily: mono, fontWeight: 500, fontSize: '0.8125rem', lineHeight: 1.4, letterSpacing: '0.04em', textTransform: 'uppercase' },
  },
  transitions: { duration: { shortest: 200, shorter: 240, short: 280, standard: 280, complex: 320, enteringScreen: 280, leavingScreen: 240 } },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 12, minHeight: 48, paddingInline: 20 },
        sizeSmall: { minHeight: 40, paddingInline: 14 },
        outlined: { borderColor: tokens.outline },
      },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: { root: { borderRadius: 16, borderColor: tokens.outlineVariant } },
    },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 16 } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 9999, fontWeight: 700, height: 40, fontSize: '0.9375rem' }, sizeSmall: { height: 28, fontSize: '0.8125rem' } } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 12, backgroundColor: tokens.surfaceLowest } } },
    MuiLink: { defaultProps: { underline: 'always' } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 24 } } },
  },
})
