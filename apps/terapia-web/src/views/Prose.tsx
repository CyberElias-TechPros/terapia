'use client'

import { Box, Container, Typography } from '@mui/material'
import { Eyebrow } from '../components/bits'

/** A calm, single-column page of text: one h1, sections with h2. */
export function Prose({ eyebrow, title, lead, children }: { eyebrow?: string; title: string; lead?: string; children: React.ReactNode }) {
  return (
    <Box component="main" id="main">
      <Container maxWidth="md" sx={{ px: { xs: 2.5, sm: 3 }, pt: { xs: 4, md: 7 } }}>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <Typography variant="h1" sx={{ mt: eyebrow ? 1 : 0 }}>
          {title}
        </Typography>
        {lead && <Typography sx={{ mt: 2, color: 'text.secondary', maxWidth: 680 }}>{lead}</Typography>}
        <Box
          sx={{
            mt: 4,
            maxWidth: 680,
            '& h2': { mt: 5, mb: 1.5 },
            '& p': { mt: 0, mb: 2 },
            '& ul': { mt: 0, mb: 2, pl: 2.5, display: 'grid', gap: 1 },
            '& li': { lineHeight: 1.65 },
          }}
        >
          {children}
        </Box>
      </Container>
    </Box>
  )
}

export function H2({ children }: { children: React.ReactNode }) {
  return <Typography variant="h2">{children}</Typography>
}
