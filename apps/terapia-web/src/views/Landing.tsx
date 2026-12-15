'use client'

import Link from 'next/link'
import { Box, Button, Card, CardContent, Container, Typography } from '@mui/material'
import PsychologyAltOutlined from '@mui/icons-material/PsychologyAltOutlined'
import LockOutlined from '@mui/icons-material/LockOutlined'
import SupportOutlined from '@mui/icons-material/SupportOutlined'
import { Eyebrow } from '../components/bits'
import { tokens } from '../theme'
import { hasConsented, useAppState } from '../lib/store'

const FEATURES = [
  {
    Icon: PsychologyAltOutlined,
    title: 'Thought records',
    text: 'Walk from one upsetting thought to a fairer view of it, in seven unhurried steps. Stop and come back whenever you like.',
    tint: tokens.secondaryContainer,
    ink: tokens.onSecondaryContainer,
  },
  {
    Icon: LockOutlined,
    title: 'Private by design',
    text: 'What you write stays in this browser on your own device. There is no account, and you can download or delete everything at any time.',
    tint: tokens.secondaryContainer,
    ink: tokens.onSecondaryContainer,
  },
  {
    Icon: SupportOutlined,
    title: 'Crisis support, always free',
    text: 'Nigerian emergency and helpline contacts are one tap away from every screen. You never need to sign up to see them.',
    tint: tokens.crisisContainer,
    ink: tokens.onCrisisContainer,
  },
]

const STEPS = [
  { title: 'Read one short lesson', text: 'Each takes about five minutes, explains a single idea in plain words, and ends with a passage of Scripture.' },
  { title: 'Try it on a real moment', text: 'A thought record, a grounding exercise or a small step, when you are ready.' },
  { title: 'Notice what helps you', text: 'An optional mood check-in and a private journal let you see your own patterns.' },
]

export default function Landing() {
  const state = useAppState()
  const inside = state ? hasConsented(state) : false

  return (
    <Box component="main" id="main">
      <Container maxWidth="md" sx={{ px: { xs: 2.5, sm: 3 }, pt: { xs: 5, md: 9 }, pb: { xs: 5, md: 8 }, textAlign: { md: 'center' } }}>
        <Eyebrow>Christian CBT self-help · Private · At your own pace</Eyebrow>
        <Typography variant="h1" sx={{ mt: 1.5, fontSize: { xs: '2rem', md: '2.75rem' }, lineHeight: 1.2 }}>
          A quiet place to untangle anxious thoughts at your own pace.
        </Typography>
        <Typography sx={{ mt: 2.5, color: 'text.secondary', maxWidth: 640, mx: { md: 'auto' } }}>
          Terapia guides you through practical Cognitive Behavioural Therapy skills, each read alongside Scripture: thought records, 5-4-3-2-1 grounding and short lessons. No streaks, no adverts, no social feed.
        </Typography>
        <Box sx={{ mt: 4, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, justifyContent: { md: 'center' } }}>
          <Button component={Link} href={inside ? '/today' : '/welcome'} variant="contained" size="large">
            {inside ? 'Open Terapia' : 'Begin'}
          </Button>
          <Button component={Link} href="/exercises/grounding" variant="outlined" size="large">
            Try 5-4-3-2-1 grounding
          </Button>
        </Box>
        <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>
          Free. No account and no email address needed.
        </Typography>
      </Container>

      <Container maxWidth="lg" sx={{ px: { xs: 2.5, sm: 3 } }}>
        <Typography variant="h2" sx={{ position: 'absolute', width: '1px', height: '1px', m: '-1px', p: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>
          What you get
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
          {FEATURES.map(({ Icon, title, text, tint, ink }) => (
            <Card key={title}>
              <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
                <Box sx={{ width: 48, height: 48, borderRadius: '12px', bgcolor: tint, color: ink, display: 'grid', placeItems: 'center', mb: 2 }}>
                  <Icon />
                </Box>
                <Typography variant="h3">{title}</Typography>
                <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                  {text}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
      </Container>

      <Container maxWidth="md" sx={{ px: { xs: 2.5, sm: 3 }, mt: { xs: 7, md: 10 } }}>
        <Typography variant="h2">How it works</Typography>
        <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0, mt: 3, display: 'grid', gap: 2 }}>
          {STEPS.map((s, i) => (
            <Box component="li" key={s.title} sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
              <Box aria-hidden sx={{ width: 36, height: 36, borderRadius: 9999, bgcolor: tokens.secondaryContainer, color: tokens.onSecondaryContainer, display: 'grid', placeItems: 'center', fontWeight: 700, flexShrink: 0 }}>
                {i + 1}
              </Box>
              <Box>
                <Typography variant="h3">{s.title}</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {s.text}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Container>

      <Container maxWidth="md" sx={{ px: { xs: 2.5, sm: 3 }, mt: { xs: 7, md: 10 } }}>
        <Card sx={{ bgcolor: tokens.surfaceLow }}>
          <CardContent sx={{ p: { xs: 3, md: 4 }, '&:last-child': { pb: { xs: 3, md: 4 } } }}>
            <Typography variant="h2">What Terapia is not</Typography>
            <Box component="ul" sx={{ mt: 2, mb: 0, pl: 2.5, display: 'grid', gap: 1, color: 'text.secondary' }}>
              <li>It is not therapy and it does not replace a doctor, psychologist or counsellor.</li>
              <li>It does not diagnose anything and it gives no advice about medicine.</li>
              <li>It is not an emergency service. Nobody watches this app in real time.</li>
            </Box>
            <Box sx={{ mt: 3, display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
              <Button component={Link} href="/about" variant="outlined">
                Read more about Terapia
              </Button>
              <Button component={Link} href="/crisis" sx={{ bgcolor: tokens.crisisContainer, color: tokens.onCrisisContainer, '&:hover': { bgcolor: '#FFC9C8' } }}>
                I need help now
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  )
}
