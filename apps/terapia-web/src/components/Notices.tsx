'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Box, Container, Link as MuiLink, Typography } from '@mui/material'
import { tokens } from '../theme'
import { lockNow, useLockStatus, useStorageWorks } from '../lib/store'
import { startOfflineSupport } from '../lib/offline'
import { SITE_URL, isFormerAddress } from '../lib/site'

/** Notes under a passcode close again after the page has been out of sight this long. */
const LOCK_AFTER_HIDDEN_MS = 5 * 60 * 1000

function Strip({ children }: { children: React.ReactNode }) {
  return (
    <Box role="status" className="no-print" sx={{ bgcolor: tokens.surfaceHigh, borderBottom: `1px solid ${tokens.outlineVariant}`, py: 1 }}>
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
        <Typography variant="body2" sx={{ color: 'text.primary' }}>
          {children}
        </Typography>
      </Container>
    </Box>
  )
}

/**
 * Things a person should be told wherever they are: that they are offline (and that the app
 * still works), and that this browser is refusing to save. Also starts the two background
 * jobs that have no screen of their own: keeping a copy of the pages for offline use, and
 * closing notes that are under a passcode when the page has been left for a while.
 */
export function Notices() {
  const pathname = usePathname() || '/'
  const storageWorks = useStorageWorks()
  const lock = useLockStatus()
  const [offline, setOffline] = useState(false)
  const [moved, setMoved] = useState(false)

  useEffect(() => {
    startOfflineSupport()
    setMoved(isFormerAddress(window.location.hostname))
    const sync = () => setOffline(!navigator.onLine)
    sync()
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)
    return () => {
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', sync)
    }
  }, [])

  useEffect(() => {
    if (lock !== 'unlocked') return
    let hiddenAt: number | null = null
    const onChange = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now()
      else if (hiddenAt !== null && Date.now() - hiddenAt >= LOCK_AFTER_HIDDEN_MS) lockNow()
      else hiddenAt = null
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [lock])

  // The welcome steps and Settings say this themselves, with more room to explain.
  const sayStorage = !storageWorks && pathname !== '/welcome' && pathname !== '/settings'

  return (
    <>
      {moved && (
        <Strip>
          Terapia now lives at{' '}
          <MuiLink href={SITE_URL} sx={{ fontWeight: 700 }}>
            {new URL(SITE_URL).hostname}
          </MuiLink>
          . Notes written at this address stay at this address. To take them with you, choose &ldquo;Download my data&rdquo; in Settings here, then &ldquo;Restore from a file&rdquo; in Settings
          there.
        </Strip>
      )}
      {offline && <Strip>You are offline. Terapia still works, and your notes stay on this device.</Strip>}
      {sayStorage && <Strip>This browser is not letting Terapia save anything, which often happens in a private window. What you write will be gone when you close the page.</Strip>}
    </>
  )
}
