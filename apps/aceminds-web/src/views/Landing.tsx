'use client'

import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid,
  Typography,
} from '@mui/material'
import AccessTime from '@mui/icons-material/AccessTime'
import CheckCircle from '@mui/icons-material/CheckCircle'
import EmojiEvents from '@mui/icons-material/EmojiEvents'
import Insights from '@mui/icons-material/Insights'
import RocketLaunch from '@mui/icons-material/RocketLaunch'
import School from '@mui/icons-material/School'
import TrendingUp from '@mui/icons-material/TrendingUp'
import { motion } from 'framer-motion'
import { Link } from '../lib/router'
import { useAuth } from '../lib/auth'
import { homeFor } from '../lib/nav'
import heroImg from '../assets/hero-cbt.webp'
import featureMock from '../assets/feature-mock.webp'
import featurePractice from '../assets/feature-practice.webp'
import featureProgress from '../assets/feature-progress.webp'
import { GRADIENTS, SHADOWS } from '../theme'
import { useEffect, useState } from 'react'
import Image from 'next/image'
import { EXAM_TYPES } from '../lib/store'
import { fetchExamAvailability, staticAvailability, type ExamAvailability } from '../lib/catalog'

const fadeUp = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.55, ease: 'easeOut' as const },
}

const stagger = {
  initial: 'hidden',
  whileInView: 'show',
  viewport: { once: true, margin: '-60px' },
  variants: { hidden: {}, show: { transition: { staggerChildren: 0.12 } } },
}

const STEPS = [
  { icon: School, title: 'Set up in 60 seconds', body: 'Pick your exam, choose subjects and a target score. No card needed.' },
  { icon: AccessTime, title: 'Practise or go full mock', body: 'Instant-feedback practice, or a timed exam exactly like the real CBT hall.' },
  { icon: TrendingUp, title: 'Fix your weak topics', body: 'Every result breaks down by subject and topic so you always know what to study next.' },
]

const MODES = [
  {
    icon: CheckCircle,
    tag: 'Learn',
    title: 'Practice mode',
    body: 'Answer, see the correct option straight away, then retry every question you got wrong.',
    gradient: GRADIENTS.success,
  },
  {
    icon: AccessTime,
    tag: 'Train',
    title: 'Timed practice',
    body: 'Build exam-condition speed with per-question or end-of-session feedback — your call.',
    gradient: GRADIENTS.primary,
  },
  {
    icon: EmojiEvents,
    tag: 'Simulate',
    title: 'Full mock exam',
    body: 'Question grid, flags, autosave, auto-submit. Scores reveal only after you submit — like the real thing.',
    gradient: GRADIENTS.amber,
  },
]

const FEATURES = [
  {
    img: featureMock.src,
    w: featureMock.width,
    h: featureMock.height,
    title: 'A mock that behaves like the real hall',
    body: 'Countdown timer, question navigator, flag-for-review, autosave that survives a dropped connection, and auto-submit when time expires.',
    points: ['Server-set deadlines', 'No answer keys on your device', 'Resume after interruption'],
  },
  {
    img: featurePractice.src,
    w: featurePractice.width,
    h: featurePractice.height,
    title: 'Feedback the moment you answer',
    body: 'See the right answer as soon as you commit, with a worked explanation where one is available. Then retry your misses until they stick.',
    points: ['Instant feedback', 'Retry-wrong loop', 'Topic-level practice'],
  },
  {
    img: featureProgress.src,
    w: featureProgress.width,
    h: featureProgress.height,
    title: 'Progress you can see and act on',
    body: 'Score rings, subject breakdowns and weak-topic alerts turn every attempt into a study plan.',
    points: ['Subject breakdown', 'Weak-topic alerts', 'Weekly activity'],
  },
]

const STATS = [
  { value: '180', label: 'questions in the real UTME' },
  { value: '400', label: 'maximum UTME score' },
  { value: '2 hrs', label: 'on the clock, like the real UTME' },
  { value: '3', label: 'practice modes' },
]

const PLANS = [
  { name: 'Free', price: '₦0', period: 'forever', items: ['20 practice questions a day', '10 theory questions a day', '1 mock exam a day', 'Instant marking and review'], cta: 'Start free' },
  {
    name: 'Basic',
    price: '₦1,500',
    period: '/month',
    items: ['Unlimited practice and theory', '10 mock exams a day', 'Progress tracking', 'One-off payment — no auto-renewal'],
    cta: 'Go Basic',
    highlight: true,
  },
  { name: 'Premium', price: '₦10,000', period: '/year', items: ['Everything in Basic', 'Unlimited mock exams', 'Weak-topic analytics', 'A full year for one payment'], cta: 'Go Premium' },
]

export default function Landing() {
  const { profile, loading: authLoading } = useAuth()
  // Until the session is known, show the visitor version: it is what the server rendered.
  const signedIn = !authLoading && Boolean(profile)
  const home = profile ? homeFor(profile) : '/dashboard'
  // Which exams are open is a database switch, so the badge follows it without a redeploy.
  const [availability, setAvailability] = useState<ExamAvailability>(staticAvailability)
  useEffect(() => {
    let alive = true
    fetchExamAvailability().then((a) => alive && setAvailability(a))
    return () => {
      alive = false
    }
  }, [])
  const short = (label: string) => label.replace(/ SSCE$/, '')
  const ready = EXAM_TYPES.filter((e) => availability[e.id]).map((e) => short(e.label))
  const soon = EXAM_TYPES.filter((e) => !availability[e.id]).map((e) => short(e.label))
  const list = (names: string[]) =>
    names.length <= 2 ? names.join(' & ') : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`
  const heroBadge = [ready.length ? `${list(ready)} ready` : '', soon.length ? `${list(soon)} coming soon` : '']
    .filter(Boolean)
    .join(' · ')

  return (
    <Box sx={{ overflow: 'hidden' }}>
      {/* ================= HERO ================= */}
      <Box
        sx={{
          background: GRADIENTS.hero,
          color: 'white',
          pt: { xs: 7, md: 10 },
          pb: { xs: 8, md: 12 },
          position: 'relative',
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'radial-gradient(rgba(255,255,255,.07) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
            opacity: 0.5,
            pointerEvents: 'none',
          },
        }}
      >
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          <Grid container spacing={5} alignItems="center">
            <Grid item xs={12} md={6}>
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              >
                <Chip
                  label={heroBadge}
                  sx={{
                    mb: 2.5,
                    bgcolor: 'rgba(245,158,11,.15)',
                    color: '#fcd34d',
                    border: '1px solid rgba(245,158,11,.45)',
                    fontWeight: 700,
                    fontSize: 13,
                    // Long badge text wraps on narrow phones instead of being cut off with "…".
                    height: 'auto',
                    maxWidth: '100%',
                    py: 0.5,
                    '& .MuiChip-label': { whiteSpace: 'normal', lineHeight: 1.4 },
                  }}
                />
                <Typography
                  variant="h2"
                  className="font-display"
                  sx={{
                    fontWeight: 700,
                    fontSize: { xs: '2.5rem', sm: '3.2rem', md: '3.7rem' },
                    lineHeight: 1.08,
                    letterSpacing: -1.5,
                  }}
                >
                  Prepare smarter.
                  <br />
                  Practice better.
                  <br />
                  <span className="gradient-text">Achieve more.</span>
                </Typography>
                <Typography
                  sx={{
                    mt: 2.5,
                    fontSize: { xs: 16, md: 18.5 },
                    lineHeight: 1.7,
                    color: '#cbd5e1',
                    maxWidth: 540,
                  }}
                >
                  The CBT practice platform built for Nigerian students — real exam format,
                  instant feedback and progress tracking that tells you exactly what to
                  study next.
                </Typography>

                <Box sx={{ display: 'flex', gap: 2, mt: 4, flexWrap: 'wrap' }}>
                  <Button
                    component={Link}
                    to={signedIn ? home : '/register'}
                    variant="contained"
                    color="secondary"
                    size="large"
                    startIcon={<RocketLaunch />}
                    sx={{ px: 4, py: 1.4, fontSize: 17 }}
                  >
                    {signedIn ? 'Continue to my dashboard' : 'Start free — no card'}
                  </Button>
                  <Button
                    component={Link}
                    to={signedIn ? '/practice' : '/login'}
                    variant="outlined"
                    size="large"
                    sx={{
                      color: 'white',
                      borderColor: 'rgba(255,255,255,.35)',
                      px: 3.5,
                      py: 1.4,
                      fontSize: 17,
                      '&:hover': { borderColor: 'white', borderWidth: 2, bgcolor: 'rgba(255,255,255,.06)' },
                    }}
                  >
                    {signedIn ? 'Practise now' : 'Log in'}
                  </Button>
                </Box>

                <Box sx={{ display: 'flex', gap: 3, mt: 4.5, flexWrap: 'wrap' }}>
                  {['Works on low-end phones', 'Every answer autosaved', 'Instant marking'].map((t) => (
                    <Box key={t} sx={{ display: 'flex', alignItems: 'center', gap: 0.8, color: '#94a3b8' }}>
                      <CheckCircle sx={{ color: '#34d399', fontSize: 18 }} />
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {t}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </motion.div>
            </Grid>

            <Grid item xs={12} md={6}>
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
                style={{ position: 'relative' }}
              >
                <Box
                  sx={{
                    borderRadius: 5,
                    overflow: 'hidden',
                    border: '1px solid rgba(255,255,255,.15)',
                    boxShadow: '0 40px 90px -30px rgba(0,0,0,.65)',
                    transform: 'perspective(1200px) rotateY(-4deg) rotateX(2deg)',
                  }}
                >
                  {/* LCP image: explicit size (no layout shift) and preloaded with high priority. */}
                  <Image
                    src={heroImg}
                    alt="Student taking a CBT exam with floating interface cards"
                    priority
                    sizes="(max-width: 900px) 100vw, 560px"
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                  />
                </Box>

                {/* floating chips */}
                <Box
                  className="floaty"
                  sx={{
                    position: 'absolute',
                    top: -18,
                    left: { xs: 8, md: -26 },
                    bgcolor: 'white',
                    color: 'text.primary',
                    px: 2,
                    py: 1.2,
                    borderRadius: 3,
                    boxShadow: SHADOWS.lift,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.2,
                    animationDelay: '0.4s',
                  }}
                >
                  <Box sx={{ width: 38, height: 38, borderRadius: 2, background: GRADIENTS.success, display: 'grid', placeItems: 'center' }}>
                    <CheckCircle sx={{ color: 'white' }} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 800, fontSize: 15, lineHeight: 1.1 }}>86%</Typography>
                    <Typography variant="caption" color="text.secondary">
                      mock score
                    </Typography>
                  </Box>
                </Box>

                <Box
                  className="floaty-slow"
                  sx={{
                    position: 'absolute',
                    bottom: -16,
                    right: { xs: 8, md: -18 },
                    bgcolor: 'white',
                    color: 'text.primary',
                    px: 2,
                    py: 1.2,
                    borderRadius: 3,
                    boxShadow: SHADOWS.amber,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.2,
                  }}
                >
                  <Box sx={{ width: 38, height: 38, borderRadius: 2, background: GRADIENTS.amber, display: 'grid', placeItems: 'center' }}>
                    <AccessTime sx={{ color: 'white' }} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 800, fontSize: 15, lineHeight: 1.1 }}>12:47</Typography>
                    <Typography variant="caption" color="text.secondary">
                      time left
                    </Typography>
                  </Box>
                </Box>
              </motion.div>
            </Grid>
          </Grid>

          {/* stats strip */}
          <Box sx={{ mt: { xs: 7, md: 10 } }}>
          <motion.div {...stagger}>
            <Box
              className="glass"
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4,1fr)' },
                gap: 2,
                borderRadius: 4,
                px: { xs: 2, md: 4 },
                py: 3,
              }}
            >
              {STATS.map((s) => (
                <motion.div key={s.label} variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}>
                  <Box sx={{ textAlign: { xs: 'center', md: 'left' } }}>
                    <Typography className="font-display" sx={{ fontSize: 38, fontWeight: 700, color: '#fbbf24', lineHeight: 1 }}>
                      {s.value}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#94a3b8', fontWeight: 600, mt: 0.5 }}>
                      {s.label}
                    </Typography>
                  </Box>
                </motion.div>
              ))}
            </Box>
          </motion.div>
          </Box>
        </Container>
      </Box>

      {/* ================= HOW IT WORKS ================= */}
      <Container maxWidth="lg" id="how" sx={{ py: { xs: 7, md: 10 } }}>
        <motion.div {...fadeUp} style={{ textAlign: 'center', marginBottom: 40 }}>
          <Chip label="HOW IT WORKS" color="primary" variant="outlined" sx={{ fontWeight: 800, mb: 1.5 }} />
          <Typography variant="h3" className="font-display" sx={{ fontWeight: 700 }}>
            From signup to <span className="gradient-text-blue">score boost</span> in 3 steps
          </Typography>
        </motion.div>

        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'repeat(3,1fr)' }, position: 'relative' }}>
          {STEPS.map((s, i) => (
            <motion.div key={s.title} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.12 }}>
              <Card sx={{ height: '100%', position: 'relative', p: 1 }}>
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      width: 54,
                      height: 54,
                      borderRadius: 3,
                      background: GRADIENTS.primary,
                      display: 'grid',
                      placeItems: 'center',
                      mb: 2,
                      boxShadow: SHADOWS.lift,
                    }}
                  >
                    <s.icon sx={{ color: 'white', fontSize: 28 }} />
                  </Box>
                  <Typography
                    className="font-display"
                    sx={{
                      position: 'absolute',
                      top: 14,
                      right: 20,
                      fontSize: 44,
                      fontWeight: 700,
                      color: 'grey.100',
                    }}
                  >
                    0{i + 1}
                  </Typography>
                  <Typography variant="h6" gutterBottom>
                    {s.title}
                  </Typography>
                  <Typography color="text.secondary" sx={{ lineHeight: 1.7 }}>
                    {s.body}
                  </Typography>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </Box>
      </Container>

      {/* ================= MODES ================= */}
      <Box sx={{ bgcolor: '#0f172a', color: 'white', py: { xs: 7, md: 10 }, position: 'relative' }}>
        <Container maxWidth="lg">
          <motion.div {...fadeUp} style={{ textAlign: 'center', marginBottom: 40 }}>
            <Chip
              label="THREE MODES"
              sx={{ bgcolor: 'rgba(245,158,11,.15)', color: '#fcd34d', border: '1px solid rgba(245,158,11,.4)', fontWeight: 800, mb: 1.5 }}
            />
            <Typography variant="h3" className="font-display" sx={{ fontWeight: 700 }}>
              Learn. Train. <span className="gradient-text">Simulate.</span>
            </Typography>
            <Typography sx={{ color: '#94a3b8', mt: 1.5, fontSize: 17 }}>
              Three modes engineered for one goal — walking into the CBT hall unshakable.
            </Typography>
          </motion.div>

          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'repeat(3,1fr)' } }}>
            {MODES.map((m, i) => (
              <motion.div key={m.title} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.12 }}>
                <Card
                  sx={{
                    height: '100%',
                    bgcolor: 'rgba(255,255,255,.05)',
                    border: '1px solid rgba(255,255,255,.1)',
                    backgroundImage: 'none',
                    transition: 'transform .25s ease, border-color .25s ease, box-shadow .25s ease',
                    '&:hover': { transform: 'translateY(-6px)', borderColor: 'rgba(245,158,11,.5)', boxShadow: '0 30px 60px -30px rgba(0,0,0,.7)' },
                  }}
                >
                  <CardContent sx={{ p: 3.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                      <Box sx={{ width: 52, height: 52, borderRadius: 3, background: m.gradient, display: 'grid', placeItems: 'center' }}>
                        <m.icon sx={{ color: 'white', fontSize: 26 }} />
                      </Box>
                      <Chip label={m.tag.toUpperCase()} size="small" sx={{ bgcolor: 'rgba(255,255,255,.1)', color: '#e2e8f0', fontWeight: 800, letterSpacing: 1 }} />
                    </Box>
                    <Typography variant="h6" sx={{ color: 'white' }} gutterBottom>
                      {m.title}
                    </Typography>
                    <Typography sx={{ color: '#94a3b8', lineHeight: 1.7 }}>{m.body}</Typography>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </Box>
        </Container>
      </Box>

      {/* ================= FEATURES ================= */}
      <Container maxWidth="lg" sx={{ py: { xs: 7, md: 10 } }}>
        <motion.div {...fadeUp} style={{ textAlign: 'center', marginBottom: 48 }}>
          <Chip label="WHY ACEMINDS" color="primary" variant="outlined" sx={{ fontWeight: 800, mb: 1.5 }} />
          <Typography variant="h3" className="font-display" sx={{ fontWeight: 700 }}>
            Built different from <span className="gradient-text-blue">question dumps</span>
          </Typography>
        </motion.div>

        <Box sx={{ display: 'grid', gap: 5 }}>
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} {...fadeUp}>
              <Card sx={{ overflow: 'hidden' }}>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', md: i % 2 === 0 ? '1.1fr 1fr' : '1fr 1.1fr' },
                    alignItems: 'center',
                  }}
                >
                  <Box
                    sx={{
                      order: { xs: 2, md: i % 2 === 0 ? 2 : 1 },
                      p: { xs: 3, md: 5 },
                      bgcolor: i % 2 === 0 ? '#f8fafc' : 'white',
                    }}
                  >
                    <Typography variant="h5" className="font-display" gutterBottom sx={{ fontWeight: 700 }}>
                      {f.title}
                    </Typography>
                    <Typography color="text.secondary" sx={{ lineHeight: 1.75, mb: 2 }}>
                      {f.body}
                    </Typography>
                    <Box sx={{ display: 'grid', gap: 1 }}>
                      {f.points.map((p) => (
                        <Box key={p} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <CheckCircle sx={{ color: 'success.main', fontSize: 19 }} />
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {p}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                  <Box
                    sx={{
                      order: { xs: 1, md: i % 2 === 0 ? 1 : 2 },
                      minHeight: 280,
                      background: i % 2 === 0 ? GRADIENTS.primary : GRADIENTS.band,
                      display: 'grid',
                      placeItems: 'center',
                      p: 3,
                    }}
                  >
                    <Box
                      component="img"
                      src={f.img}
                      alt={f.title}
                      loading="lazy"
                      decoding="async"
                      width={f.w}
                      height={f.h}
                      sx={{
                        width: '100%',
                        height: 'auto',
                        maxWidth: 380,
                        borderRadius: 3,
                        boxShadow: '0 30px 60px -25px rgba(0,0,0,.5)',
                      }}
                    />
                  </Box>
                </Box>
              </Card>
            </motion.div>
          ))}
        </Box>
      </Container>

      {/* ================= PRICING ================= */}
      <Box sx={{ bgcolor: '#f1f5f9', py: { xs: 7, md: 10 } }} id="pricing">
        <Container maxWidth="lg">
          <motion.div {...fadeUp} style={{ textAlign: 'center', marginBottom: 40 }}>
            <Chip label="PRICING" color="primary" variant="outlined" sx={{ fontWeight: 800, mb: 1.5 }} />
            <Typography variant="h3" className="font-display" sx={{ fontWeight: 700 }}>
              Start free. Upgrade when <span className="gradient-text-blue">you're ready</span>.
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1.5, fontSize: 17 }}>
              No card required to begin. Cancel anytime.
            </Typography>
          </motion.div>

          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'repeat(3,1fr)' }, alignItems: 'stretch' }}>
            {PLANS.map((p, i) => (
              <motion.div key={p.name} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.1 }}>
                <Card
                  sx={{
                    height: '100%',
                    position: 'relative',
                    ...(p.highlight && {
                      border: '2px solid transparent',
                      background: 'linear-gradient(#fff, #fff) padding-box, ' + GRADIENTS.primary + ' border-box',
                      boxShadow: SHADOWS.lift,
                      transform: { md: 'scale(1.04)' },
                    }),
                  }}
                >
                  {p.highlight && (
                    <Chip
                      label="MOST POPULAR"
                      size="small"
                      sx={{
                        position: 'absolute',
                        top: -14,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: GRADIENTS.amber,
                        color: '#111827',
                        fontWeight: 800,
                        letterSpacing: 1,
                        boxShadow: SHADOWS.amber,
                      }}
                    />
                  )}
                  <CardContent sx={{ p: 3.5 }}>
                    <Typography variant="h6" gutterBottom>
                      {p.name}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, mb: 2 }}>
                      <Typography className="font-display" sx={{ fontSize: 40, fontWeight: 700, color: 'primary.main', lineHeight: 1 }}>
                        {p.price}
                      </Typography>
                      <Typography color="text.secondary">{p.period}</Typography>
                    </Box>
                    <Box sx={{ display: 'grid', gap: 1.2, mb: 3 }}>
                      {p.items.map((item) => (
                        <Box key={item} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                          <CheckCircle sx={{ color: 'success.main', fontSize: 18 }} />
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {item}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                    <Button
                      component={Link}
                      to={signedIn ? (p.price === '₦0' ? home : '/upgrade') : '/register'}
                      fullWidth
                      variant={p.highlight ? 'contained' : 'outlined'}
                      size="large"
                    >
                      {signedIn && p.price === '₦0' ? 'Go to my dashboard' : p.cta}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </Box>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 3, textAlign: 'center' }}>
            Early pricing — designed for testing, not locked in. Secure checkout via Paystack.
          </Typography>
        </Container>
      </Box>

      {/* ================= FINAL CTA ================= */}
      <Container maxWidth="lg" sx={{ py: { xs: 7, md: 10 } }}>
        <motion.div {...fadeUp}>
          <Box
            sx={{
              background: GRADIENTS.band,
              borderRadius: 5,
              px: { xs: 3, md: 8 },
              py: { xs: 5, md: 7 },
              textAlign: 'center',
              color: 'white',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 40px 80px -30px rgba(37,99,235,.6)',
              '&::before': {
                content: '""',
                position: 'absolute',
                width: 420,
                height: 420,
                borderRadius: '50%',
                bgcolor: 'rgba(255,255,255,.08)',
                top: -160,
                right: -120,
              },
            }}
          >
            <Typography variant="h3" className="font-display" sx={{ fontWeight: 700, position: 'relative' }}>
              Your future score starts with one practice session.
            </Typography>
            <Typography sx={{ color: '#dbeafe', mt: 1.5, fontSize: 17.5, position: 'relative' }}>
              {signedIn ? 'Pick up where you left off.' : 'Join AceMinds free today — set up in under a minute.'}
            </Typography>
            <Button
              component={Link}
              to={signedIn ? home : '/register'}
              variant="contained"
              color="secondary"
              size="large"
              startIcon={<Insights />}
              sx={{ mt: 3.5, px: 5, py: 1.5, fontSize: 17, position: 'relative' }}
            >
              {signedIn ? 'Continue to my dashboard' : 'Create my free account'}
            </Button>
          </Box>
        </motion.div>
      </Container>
    </Box>
  )
}
