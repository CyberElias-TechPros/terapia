'use client'

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid,
  Typography,
} from '@mui/material'
import EmojiEvents from '@mui/icons-material/EmojiEvents'
import MenuBook from '@mui/icons-material/MenuBook'
import MyLocation from '@mui/icons-material/MyLocation'
import Replay from '@mui/icons-material/Replay'
import Whatshot from '@mui/icons-material/Whatshot'
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link } from '../lib/router'
import { useAuth } from '../lib/auth'
import { SUBJECTS, formatTarget, getExam, getSubject, getSubjectByCode, mockChange, mockMark, subjectName } from '../lib/store'
import { loadExamState, loadLocalMistakes, loadResults, weeklyActivity } from '../lib/progress'
import { getStats, remote, type StatsPayload } from '../lib/cbt'
import ScoreRing from '../components/ScoreRing'
import { GRADIENTS, SHADOWS } from '../theme'
import { subjectStyle } from '../lib/visuals'
import emptyImg from '../assets/empty-state.webp'

const fadeUp = {
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: 'easeOut' as const },
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function Dashboard() {
  const { profile } = useAuth()
  const exam = getExam(profile?.examType)
  const [stats, setStats] = useState<StatsPayload | null>(null)
  const [statsFailed, setStatsFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!remote) return
    let alive = true
    setStatsFailed(false)
    getStats()
      .then((s) => alive && setStats(s))
      .catch(() => alive && setStatsFailed(true))
    return () => {
      alive = false
    }
  }, [attempt])

  // A mock that is still on the clock comes first: the timer does not wait.
  const active = loadExamState()
  const activeLeftMin =
    active && !active.submittedAt ? Math.floor((new Date(active.expiresAt).getTime() - Date.now()) / 60000) : null

  // Local records power demo mode and remain a fallback while stats load.
  const results = loadResults()
  const lastMockLocal = results.find((r) => r.kind === 'mock')
  const lastPracticeLocal = results.find((r) => r.kind === 'practice')

  const lastMock = stats?.recentResults[0]
    ? {
        score: stats.recentResults[0].score,
        total: stats.recentResults[0].total,
        finishedAt: stats.recentResults[0].submittedAt,
        breakdown: stats.recentResults[0].breakdown,
      }
    : lastMockLocal
  const previousMock = stats ? stats.recentResults[1] ?? null : results.filter((r) => r.kind === 'mock')[1] ?? null
  const lastPractice = stats?.lastPracticeSet
    ? {
        score: stats.lastPracticeSet.correct,
        total: stats.lastPracticeSet.total,
        finishedAt: stats.lastPracticeSet.at,
      }
    : lastPracticeLocal
  const week = stats?.week ?? weeklyActivity()
  const weekTotal = week.reduce((a, b) => a + b.count, 0)
  const weekPeak = Math.max(1, ...week.map((d) => d.count))
  const firstName = (profile?.fullName ?? '').trim().split(/\s+/)[0]
  const targetValue = profile?.targetScore && profile.targetScore > 0 ? profile.targetScore : exam.target.default
  const hasResults = stats
    ? stats.recentResults.length > 0 || stats.totals.answered > 0
    : results.length > 0

  // The last mock as its headline mark (out of 400 for a full UTME mock), how it compares
  // with the one before, and how far it is from the learner's target.
  const lastMark = lastMock && lastMock.total > 0 ? mockMark(exam, lastMock) : null
  const lastChange = lastMock ? mockChange(exam, lastMock, previousMock) : null
  const hasTarget = Boolean(profile?.targetScore && profile.targetScore > 0)
  const toTarget =
    lastMark && hasTarget && lastMark.unit === (exam.target.unit === 'score' ? 'score' : 'percent') ? targetValue - lastMark.value : null
  const mockNote = [
    lastChange ? `${lastChange.text} ${lastChange.delta === 0 ? 'as' : 'on'} the one before` : null,
    toTarget === null ? null : toTarget > 0 ? `${toTarget} to your target` : 'target reached',
  ]
    .filter(Boolean)
    .join(' · ')

  // Wrong answers not yet put right (server count; the device's own list in demo mode).
  const openMistakes = remote ? stats?.mistakes?.open ?? 0 : Object.keys(loadLocalMistakes()).length

  // The weakest topic, where the plan includes topic-level analytics.
  const weakTopic = (stats?.weakTopics ?? []).find((t) => t.accuracy < 70 && getSubjectByCode(t.subjectCode)) ?? null
  const weakTopicSubject = weakTopic ? getSubjectByCode(weakTopic.subjectCode) ?? null : null

  // Recommend the subject with the worst accuracy among recent attempts.
  let weakestSubject: (typeof SUBJECTS)[number] | null = null
  if (stats) {
    const weakest = [...stats.subjects]
      .filter((s) => s.code !== 'MISC')
      .sort((a, b) => a.accuracy - b.accuracy)[0]
    weakestSubject = weakest ? SUBJECTS.find((s) => s.code === weakest.code) ?? null : null
  } else {
    const bySubject = new Map<string, { correct: number; total: number }>()
    for (const r of results) {
      if (!r.subjectId) continue
      const cur = bySubject.get(r.subjectId) ?? { correct: 0, total: 0 }
      cur.correct += r.score
      cur.total += r.total
      bySubject.set(r.subjectId, cur)
    }
    const weakest = [...bySubject.entries()]
      .map(([id, v]) => ({ id, pct: v.total ? v.correct / v.total : 1 }))
      .sort((a, b) => a.pct - b.pct)[0]
    weakestSubject = weakest ? SUBJECTS.find((s) => s.id === weakest.id) ?? null : null
  }
  const weakStyle = subjectStyle((weakTopicSubject ?? weakestSubject)?.id)
  const firstSubject = getSubject(profile?.subjects[0]) ?? getSubject(exam.requiredSubjectIds[0])
  const firstSubjectName = firstSubject ? subjectName(firstSubject, exam) : 'your first subject'

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 } }}>
      {/* ===== Hero banner ===== */}
      <motion.div {...fadeUp}>
        <Box
          sx={{
            background: GRADIENTS.hero,
            borderRadius: 5,
            color: 'white',
            p: { xs: 3, md: 4.5 },
            display: 'flex',
            flexWrap: 'wrap',
            gap: 3,
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 30px 70px -30px rgba(30,64,175,.7)',
            '&::after': {
              content: '""',
              position: 'absolute',
              inset: 0,
              backgroundImage: 'radial-gradient(rgba(255,255,255,.07) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
              pointerEvents: 'none',
            },
          }}
        >
          <Box sx={{ position: 'relative', zIndex: 1 }}>
            <Chip
              label={`${exam.label} · Target ${formatTarget(exam, targetValue)}`}
              sx={{ bgcolor: 'rgba(245,158,11,.18)', color: '#fcd34d', border: '1px solid rgba(245,158,11,.45)', fontWeight: 700 }}
            />
            <Typography variant="h4" component="h1" className="font-display" sx={{ fontWeight: 700, mt: 1.5 }}>
              {greeting()}
              {firstName ? `, ${firstName}` : ''} 👋
            </Typography>
            <Typography sx={{ color: '#94a3b8', mt: 0.8, fontWeight: 500 }}>
              {(profile?.subjects ?? [])
                .map((id) => getSubject(id))
                .filter((x): x is NonNullable<typeof x> => Boolean(x))
                .map((x) => subjectName(x, exam))
                .join(' · ')}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.5, mt: 2.5, flexWrap: 'wrap' }}>
              <Button component={Link} to="/practice" variant="contained" color="secondary" startIcon={<MenuBook />}>
                Practise now
              </Button>
              <Button
                component={Link}
                to="/mock"
                variant="outlined"
                sx={{
                  color: 'white',
                  borderColor: 'rgba(255,255,255,.4)',
                  '&:hover': { borderColor: 'white', borderWidth: 2, bgcolor: 'rgba(255,255,255,.07)' },
                }}
                startIcon={<EmojiEvents />}
              >
                Take a mock
              </Button>
              <Button
                component={Link}
                to="/progress"
                variant="outlined"
                sx={{
                  color: 'white',
                  borderColor: 'rgba(255,255,255,.4)',
                  '&:hover': { borderColor: 'white', borderWidth: 2, bgcolor: 'rgba(255,255,255,.07)' },
                }}
                startIcon={<Whatshot />}
              >
                {stats ? `${stats.streak.current}-day streak` : 'Progress'}
              </Button>
            </Box>
          </Box>
          <Box sx={{ position: 'relative', zIndex: 1, display: { xs: 'none', sm: 'block' } }}>
            <ScoreRing
              value={targetValue}
              max={exam.target.max}
              size={150}
              strokeWidth={13}
              gradientFrom="#fbbf24"
              gradientTo="#f59e0b"
              label="Target"
              sublabel="your goal"
              onDark
            />
          </Box>
        </Box>
      </motion.div>

      {activeLeftMin !== null && (
        <Alert
          severity={activeLeftMin > 0 ? 'warning' : 'info'}
          sx={{ mt: 3 }}
          action={
            <Button color="inherit" size="small" component={Link} to="/mock">
              {activeLeftMin > 0 ? 'Resume' : 'See score'}
            </Button>
          }
        >
          {activeLeftMin > 0
            ? `You have a mock in progress — about ${activeLeftMin} minute${activeLeftMin === 1 ? '' : 's'} left, and the timer is still running.`
            : 'Time ran out on your last mock. Open it to see your score.'}
        </Alert>
      )}
      {statsFailed && (
        <Alert
          severity="warning"
          sx={{ mt: 3 }}
          action={
            <Button color="inherit" size="small" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </Button>
          }
        >
          We couldn&apos;t load your latest scores, so this page may be out of date. Practice and mocks still work.
        </Alert>
      )}

      {/* ===== Empty state ===== */}
      {!hasResults && (
        <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.1 }}>
          <Card sx={{ mt: 3, overflow: 'hidden' }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1.2fr' }, alignItems: 'center' }}>
              <Box component="img" src={emptyImg.src} alt="" sx={{ width: '100%', p: 3, order: { xs: 2, sm: 1 } }} />
              <Box sx={{ p: 4, order: { xs: 1, sm: 2 } }}>
                <Typography variant="h5" component="h2" className="font-display" fontWeight={700}>
                  Your journey starts here
                </Typography>
                <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.7 }}>
                  Take your first practice session or dive into a timed mock — your scores,
                  weak topics and streaks will show up right here.
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, mt: 2.5, flexWrap: 'wrap' }}>
                  <Button component={Link} to="/practice" variant="contained">
                    Start first practice
                  </Button>
                  <Button component={Link} to="/mock" variant="outlined">
                    {remote ? 'Take a timed mock' : 'Try a demo mock'}
                  </Button>
                </Box>
              </Box>
            </Box>
          </Card>
        </motion.div>
      )}

      {/* ===== Stat cards ===== */}
      <Grid container spacing={3} sx={{ mt: hasResults ? 3 : 0.5 }}>
        {[
          {
            key: 'mock',
            icon: EmojiEvents,
            gradient: GRADIENTS.primary,
            label: 'Last mock',
            value: lastMock ? (lastMark?.unit === 'score' ? `${lastMark.value}/400` : `${lastMock.score}/${lastMock.total}`) : '—',
            sub: lastMock
              ? `${lastMark?.unit === 'score' ? `${lastMock.score} of ${lastMock.total} right` : `${Math.round((lastMock.score / lastMock.total) * 100)}%`} · ${new Date(lastMock.finishedAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}`
              : 'No mock yet',
            note: mockNote,
            noteColor: !lastChange || lastChange.delta === 0 ? 'text.primary' : lastChange.delta < 0 ? 'warning.dark' : 'success.dark',
            cta: lastMock ? 'Take another mock' : 'Start first mock',
            to: '/mock',
          },
          {
            key: 'practice',
            icon: MenuBook,
            gradient: GRADIENTS.success,
            note: '',
            noteColor: 'text.secondary',
            label: 'Last practice',
            value: lastPractice ? `${lastPractice.score}/${lastPractice.total}` : '—',
            sub: lastPractice ? `Finished ${new Date(lastPractice.finishedAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}` : 'Practise to see feedback',
            cta: 'Practise now',
            to: '/practice',
          },
          {
            key: 'week',
            icon: Whatshot,
            gradient: GRADIENTS.amber,
            note: '',
            noteColor: 'text.secondary',
            label: 'This week',
            value: String(weekTotal),
            sub: weekTotal === 0 ? 'No sessions yet — start one!' : `session${weekTotal > 1 ? 's' : ''} completed`,
            cta: 'Keep the momentum',
            to: '/practice',
          },
        ].map((card, i) => (
          <Grid item xs={12} md={4} key={card.key}>
            <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 * (i + 1) }}>
              <Card
                sx={{
                  height: '100%',
                  transition: 'transform .2s ease, box-shadow .2s ease',
                  '&:hover': { transform: 'translateY(-4px)', boxShadow: SHADOWS.lift },
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Box sx={{ width: 46, height: 46, borderRadius: 2.5, background: card.gradient, display: 'grid', placeItems: 'center' }}>
                      <card.icon sx={{ color: 'white', fontSize: 24 }} />
                    </Box>
                    <Typography variant="overline" color="text.secondary">
                      {card.label}
                    </Typography>
                  </Box>
                  <Typography className="font-display" sx={{ fontSize: 40, fontWeight: 700, lineHeight: 1 }}>
                    {card.value}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, minHeight: 20 }}>
                    {card.sub}
                  </Typography>
                  {card.note && (
                    <Typography variant="body2" sx={{ mt: 0.3, fontWeight: 700, color: card.noteColor }}>
                      {card.note}
                    </Typography>
                  )}
                  <Button component={Link} to={card.to} size="small" sx={{ mt: 1.5, px: 0 }}>
                    {card.cta} →
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        ))}
      </Grid>

      {/* ===== Mistakes to put right ===== */}
      {openMistakes > 0 && (
        <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.26 }}>
          <Card sx={{ mt: 3, borderLeft: '5px solid #f59e0b' }}>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 }, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Box sx={{ flex: '1 1 260px' }}>
                <Typography variant="h6" component="h2" className="font-display">
                  {openMistakes} mistake{openMistakes === 1 ? '' : 's'} to put right
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Questions you got wrong and have not yet got right. Each one you answer correctly comes off the list.
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                <Button component={Link} to="/practice?mistakes=1" variant="contained" color="secondary" startIcon={<Replay />}>
                  {openMistakes > 10 ? 'Drill 10 now' : 'Drill them now'}
                </Button>
                <Button component={Link} to="/mistakes" variant="outlined">
                  See the list
                </Button>
              </Box>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ===== Weekly activity + weak topics ===== */}
      <Grid container spacing={3} sx={{ mt: 0.5 }}>
        <Grid item xs={12} md={7}>
          <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.3 }}>
            <Card sx={{ height: '100%' }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" component="h2" className="font-display">
                    Weekly activity
                  </Typography>
                  <Chip label={`${weekTotal} this week`} size="small" color={weekTotal > 0 ? 'primary' : 'default'} variant="outlined" />
                </Box>
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-end', height: 150 }}>
                  {week.map((d, i) => (
                    <Box key={d.day} sx={{ flex: 1, textAlign: 'center' }}>
                      <motion.div
                        initial={{ height: 6 }}
                        animate={{ height: Math.max(8, Math.round((d.count / weekPeak) * 96)) }}
                        transition={{ duration: 0.6, delay: 0.35 + i * 0.05, ease: 'easeOut' }}
                        style={{
                          borderRadius: 10,
                          background: d.count ? GRADIENTS.primary : '#e2e8f0',
                          minHeight: 8,
                        }}
                      />
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: 'block', mt: 0.8 }}>
                        {d.day}
                      </Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: d.count ? 'primary.main' : 'text.disabled' }}>
                        {d.count}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>

        <Grid item xs={12} md={5}>
          <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.38 }}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ p: 3, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1.5 }}>
                  <Box sx={{ width: 40, height: 40, borderRadius: 2, background: weakStyle.gradient, display: 'grid', placeItems: 'center' }}>
                    <MyLocation sx={{ color: 'white' }} />
                  </Box>
                  <Typography variant="h6" component="h2" className="font-display">
                    Recommended next
                  </Typography>
                </Box>
                {weakTopic && weakTopicSubject ? (
                  <>
                    <Typography variant="h6" component="h3" fontWeight={700} sx={{ color: weakStyle.ink }}>
                      Fix your weakest topic: {weakTopic.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, mb: 2, flexGrow: 1 }}>
                      {subjectName(weakTopicSubject, exam)} · you have got {weakTopic.correct} of {weakTopic.total} right here ({weakTopic.accuracy}%), your
                      lowest of any topic.
                    </Typography>
                    <Button
                      component={Link}
                      to={`/practice?subject=${weakTopicSubject.id}&topic=${encodeURIComponent(weakTopic.code)}`}
                      variant="contained"
                      fullWidth
                    >
                      Start 10 questions
                    </Button>
                  </>
                ) : (
                  <>
                    <Typography variant="h6" component="h3" fontWeight={700} sx={{ color: weakestSubject ? weakStyle.ink : 'text.primary' }}>
                      {weakestSubject ? `Strengthen ${subjectName(weakestSubject, exam)}` : `Start with ${firstSubjectName}`}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, mb: 2, flexGrow: 1 }}>
                      {weakestSubject
                        ? 'Your recent accuracy here is the lowest — a focused session will lift your overall score fastest.'
                        : 'Once you complete a few sessions, we will pinpoint the exact topics holding your score back.'}
                    </Typography>
                    <Button
                      component={Link}
                      to={`/practice?subject=${(weakestSubject ?? firstSubject)?.id ?? ''}`}
                      variant="contained"
                      fullWidth
                    >
                      {weakestSubject ? `Practise ${subjectName(weakestSubject, exam)}` : 'Start practising'}
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
      </Grid>
    </Container>
  )
}
