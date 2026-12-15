'use client'

import Link from 'next/link'
import { Box, Button, Card, CardContent, Container, Link as MuiLink, Typography } from '@mui/material'
import CallOutlined from '@mui/icons-material/CallOutlined'
import ChatOutlined from '@mui/icons-material/ChatOutlined'
import { Eyebrow } from '../components/bits'
import { tokens } from '../theme'
import { CRISIS_LINES, WORLD_DIRECTORY, type CrisisLine } from '../lib/crisis'

const CHECKED = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })

function Line({ line }: { line: CrisisLine }) {
  const emergency = line.group === 'emergency'
  const whatsapp = line.href.startsWith('https://wa.me/')
  return (
    <Card component="li" sx={{ listStyle: 'none', borderColor: emergency ? tokens.crisis : tokens.outlineVariant, borderWidth: emergency ? 2 : 1 }}>
      <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
        <Eyebrow>{emergency ? 'Emergency' : whatsapp ? 'Write to someone' : 'Talk to someone'}</Eyebrow>
        <Typography variant="h3" component="h3" sx={{ mt: 0.5 }}>
          {line.name}
        </Typography>
        <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
          {line.about}
        </Typography>
        <Button
          component="a"
          href={line.href}
          {...(whatsapp ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          variant="contained"
          size="large"
          startIcon={whatsapp ? <ChatOutlined /> : <CallOutlined />}
          sx={{ mt: 2, width: { xs: '100%', sm: 'auto' }, bgcolor: tokens.crisis, '&:hover': { bgcolor: '#5A2A2C' } }}
        >
          {line.action}
        </Button>
        <Typography variant="caption" sx={{ display: 'block', mt: 1.5, color: 'text.secondary' }}>
          {whatsapp ? `WhatsApp ${line.display}. ` : ''}Hours: {line.hours}. {line.cost}.
        </Typography>
      </CardContent>
    </Card>
  )
}

export default function Crisis() {
  const checked = CHECKED.format(new Date(`${CRISIS_LINES[0].checked}T12:00:00Z`))
  return (
    <Box component="main" id="main">
      <Container maxWidth="md" sx={{ px: { xs: 2.5, sm: 3 }, pt: { xs: 4, md: 7 } }}>
        <Eyebrow>Crisis support · Always free</Eyebrow>
        <Typography variant="h1" sx={{ mt: 1 }}>
          You do not have to carry this alone
        </Typography>
        <Typography sx={{ mt: 2, maxWidth: 680 }}>
          <strong>Terapia is not monitored. Nobody here will see that you opened this page.</strong> If you might harm yourself, or someone is in danger, please contact one of these now, or go to
          the nearest hospital.
        </Typography>

        <Box component="ul" aria-label="Crisis contacts in Nigeria" sx={{ p: 0, m: 0, mt: 4, display: 'grid', gap: 2 }}>
          {CRISIS_LINES.map((line) => (
            <Line key={line.id} line={line} />
          ))}
        </Box>

        <Typography variant="h2" sx={{ mt: 6 }}>
          If you cannot call right now
        </Typography>
        <Box component="ul" sx={{ mt: 2, pl: 2.5, display: 'grid', gap: 1, maxWidth: 680 }}>
          <li>Tell one person you trust how bad it is, in person or by message. You can simply say: &ldquo;I am not safe on my own tonight.&rdquo;</li>
          <li>Move away from anything you could use to hurt yourself, or ask someone to keep it for you.</li>
          <li>Stay where other people are, if you can.</li>
        </Box>

        <Typography variant="h2" sx={{ mt: 6 }}>
          To steady yourself for a few minutes
        </Typography>
        <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary', maxWidth: 680 }}>
          These can take the edge off while you wait for help. They are not a replacement for it.
        </Typography>
        <Box sx={{ mt: 2, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5 }}>
          <Button component={Link} href="/exercises/grounding" variant="outlined">
            Open 5-4-3-2-1 grounding
          </Button>
          <Button component={Link} href="/exercises/breathing" variant="outlined">
            Open paced breathing
          </Button>
        </Box>

        <Typography variant="h2" sx={{ mt: 6 }}>
          Outside Nigeria
        </Typography>
        <Typography sx={{ mt: 1, maxWidth: 680 }}>
          Call your local emergency number. To find a helpline in your country, see{' '}
          <MuiLink href={WORLD_DIRECTORY.href} target="_blank" rel="noopener noreferrer">
            {WORLD_DIRECTORY.name}
          </MuiLink>
          .
        </Typography>

        <Typography variant="caption" sx={{ display: 'block', mt: 6, color: 'text.secondary', maxWidth: 680 }}>
          These contacts were last compared with each organisation&rsquo;s own website on {checked}. Terapia is not connected to any of them. If one does not answer, try another.
        </Typography>
      </Container>
    </Box>
  )
}
