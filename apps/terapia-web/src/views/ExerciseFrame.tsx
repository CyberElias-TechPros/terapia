'use client'

import Link from 'next/link'
import { Box, Button, Container, Typography } from '@mui/material'
import ArrowBack from '@mui/icons-material/ArrowBack'
import { Eyebrow } from '../components/bits'
import { hasConsented, useAppState, useLockStatus } from '../lib/store'

/**
 * Grounding and breathing are open to everyone, with no welcome steps in the way, because a
 * person may arrive here from the crisis page. Nothing typed or tapped in them is kept.
 */
export function ExerciseFrame({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  const inside = useInside()
  return (
    <Box component="main" id="main">
      <Container maxWidth="sm" sx={{ px: { xs: 2.5, sm: 3 }, pt: { xs: 3, md: 5 } }}>
        <Button component={Link} href={inside ? '/today' : '/'} startIcon={<ArrowBack />} size="small" color="inherit" sx={{ ml: -1.5, mb: 1 }}>
          {inside ? 'Back to Today' : 'Back to the start'}
        </Button>
        <Eyebrow>{eyebrow}</Eyebrow>
        <Typography variant="h1" sx={{ mt: 1 }}>
          {title}
        </Typography>
        {children}
      </Container>
    </Box>
  )
}

export function useInside(): boolean {
  const state = useAppState()
  const lock = useLockStatus()
  return lock === 'locked' || (state ? hasConsented(state) : false)
}
