'use client'

import Link from 'next/link'
import { Box, Container, Link as MuiLink, Typography } from '@mui/material'
import { tokens } from '../theme'

export function Footer() {
  return (
    <Box component="footer" className="no-print" sx={{ borderTop: `1px solid ${tokens.outlineVariant}`, mt: 8, py: 4, pb: { xs: 14, md: 4 } }}>
      <Container maxWidth="lg" sx={{ px: { xs: 2.5, sm: 3 } }}>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 640 }}>
          Terapia is educational self-help. It is not a diagnosis, not treatment and not an emergency service. Nobody watches this app in real time.
        </Typography>
        <Box component="nav" aria-label="Footer" sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mt: 2 }}>
          <MuiLink component={Link} href="/about" color="text.primary" variant="body2">
            What Terapia is
          </MuiLink>
          <MuiLink component={Link} href="/help" color="text.primary" variant="body2">
            Help
          </MuiLink>
          <MuiLink component={Link} href="/privacy" color="text.primary" variant="body2">
            Privacy
          </MuiLink>
          <MuiLink component={Link} href="/terms" color="text.primary" variant="body2">
            Terms
          </MuiLink>
          <MuiLink component={Link} href="/crisis" color="text.primary" variant="body2">
            Crisis support (always free)
          </MuiLink>
        </Box>
      </Container>
    </Box>
  )
}
