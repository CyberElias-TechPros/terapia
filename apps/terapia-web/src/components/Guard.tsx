'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Box, CircularProgress } from '@mui/material'
import { LockScreen } from './LockScreen'
import { hasConsented, useAppState, useLockStatus } from '../lib/store'

/**
 * The private screens open only after the welcome steps (what Terapia is and is not, age,
 * where notes are kept). Anyone else is taken to /welcome and brought back afterwards.
 *
 * When a passcode is set, they also stay closed until it has been given: the lock screen is
 * shown in their place, and nothing a person wrote is on the page behind it.
 */
export function Guard({ children }: { children: React.ReactNode }) {
  const state = useAppState()
  const lock = useLockStatus()
  const router = useRouter()
  const pathname = usePathname() || '/today'
  const locked = lock === 'locked'
  const allowed = state && !locked ? hasConsented(state) : false

  useEffect(() => {
    if (state && !locked && !allowed) router.replace(`/welcome?next=${encodeURIComponent(pathname)}`)
  }, [state, locked, allowed, router, pathname])

  if (locked) return <LockScreen />
  if (!allowed) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '50vh' }} role="status" aria-label="Opening Terapia">
        <CircularProgress size={28} aria-label="Opening Terapia" />
      </Box>
    )
  }
  return <>{children}</>
}
