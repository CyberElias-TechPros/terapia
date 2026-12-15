'use client'

import { Box, Button, Container, Typography } from '@mui/material'
import CallOutlined from '@mui/icons-material/CallOutlined'
import { Eyebrow } from '../components/bits'
import { tokens } from '../theme'
import { CRISIS_LINES } from '../lib/crisis'

/**
 * Shown when there is no connection and the page asked for has not been saved on the device.
 * The phone numbers are on the page itself, because a call needs no data.
 */
export default function Offline() {
  const calls = CRISIS_LINES.filter((l) => l.href.startsWith('tel:'))
  return (
    <Box component="main" id="main">
      <Container maxWidth="sm" sx={{ px: { xs: 2.5, sm: 3 }, pt: { xs: 4, md: 7 } }}>
        <Eyebrow>No connection</Eyebrow>
        <Typography variant="h1" sx={{ mt: 1 }}>
          This page is not saved on this device yet
        </Typography>
        <Typography sx={{ mt: 2, color: 'text.secondary' }}>
          You are offline, and this page has not been opened here before. Nothing of yours has been lost. The pages you have already used still work.
        </Typography>
        <Box sx={{ mt: 3, display: 'flex', gap: 1.5, flexDirection: { xs: 'column', sm: 'row' } }}>
          {/* Plain links: a full page load is answered from the copy kept on the device. */}
          <Button component="a" href="/today" variant="contained" size="large">
            Go to Today
          </Button>
          <Button component="a" href="/crisis" variant="outlined" size="large">
            Open crisis support
          </Button>
        </Box>

        <Typography variant="h2" sx={{ mt: 6 }}>
          If you need help now
        </Typography>
        <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
          A phone call does not need data.
        </Typography>
        <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2, display: 'grid', gap: 1.5 }}>
          {calls.map((l) => (
            <li key={l.id}>
              <Button component="a" href={l.href} variant="contained" size="large" startIcon={<CallOutlined />} fullWidth sx={{ bgcolor: tokens.crisis, '&:hover': { bgcolor: '#5A2A2C' } }}>
                {l.action}
              </Button>
              <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: 'text.secondary' }}>
                {l.name}. {l.cost}.
              </Typography>
            </li>
          ))}
        </Box>
      </Container>
    </Box>
  )
}
