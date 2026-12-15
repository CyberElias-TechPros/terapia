import type { Metadata } from 'next'
import { Box, Container } from '@mui/material'
import { Guard } from '../../components/Guard'
import { AppNav } from '../../components/AppNav'

// The private screens are never listed by search engines.
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Guard>
      <Container maxWidth="lg" sx={{ px: { xs: 2.5, sm: 3 }, pt: { xs: 3, md: 5 }, display: 'flex', gap: 5 }}>
        <AppNav />
        <Box component="main" id="main" sx={{ flexGrow: 1, minWidth: 0, maxWidth: 720 }}>
          {children}
        </Box>
      </Container>
    </Guard>
  )
}
