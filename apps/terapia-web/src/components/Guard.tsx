'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Box, CircularProgress } from '@mui/material'
import { hasConsented, useAppState } from '../lib/store'

/**
 * The private screens open only after the welcome steps (what Terapia is and is not, age,
 * where notes are kept). Anyone else is taken to /welcome and brought back afterwards.
 */
export function Guard({ children }: { children: React.ReactNode }) {
  const state = useAppState()
  const router = useRouter()
  const pathname = usePathname() || '/today'
  const allowed = state ? hasConsented(state) : false

  useEffect(() => {
    if (state && !allowed) router.replace(`/welcome?next=${encodeURIComponent(pathname)}`)
  }, [state, allowed, router, pathname])

  if (!allowed) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '50vh' }} role="status" aria-label="Opening Terapia">
        <CircularProgress size={28} />
      </Box>
    )
  }
  return <>{children}</>
}
