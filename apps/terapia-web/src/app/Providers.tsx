'use client'

import { useEffect } from 'react'
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter'
import { ThemeProvider } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import { theme } from '../theme'
import { useAppState } from '../lib/store'

/** Apply "larger text" and "less motion" from Settings to the whole page. */
function PreferenceClasses() {
  const state = useAppState()
  const large = Boolean(state?.preferences.largeText)
  const still = Boolean(state?.preferences.reducedMotion)
  useEffect(() => {
    document.documentElement.classList.toggle('large-text', large)
    document.documentElement.classList.toggle('reduced-motion', still)
  }, [large, still])
  return null
}

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <PreferenceClasses />
        {children}
      </ThemeProvider>
    </AppRouterCacheProvider>
  )
}
