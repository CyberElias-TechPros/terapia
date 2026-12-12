'use client'

import { useEffect, useState } from 'react'
import {
  Box, Button, Card, CardContent, Chip, Container, Grid, LinearProgress, Typography,
} from '@mui/material'
import Whatshot from '@mui/icons-material/Whatshot'
import GppMaybe from '@mui/icons-material/GppMaybe'
import Timeline from '@mui/icons-material/Timeline'
import EmojiEvents from '@mui/icons-material/EmojiEvents'
import { motion } from 'framer-motion'
import { Link } from '../lib/router'
import { getStats, type StatsPayload } from '../lib/cbt'
import { remote } from '../lib/cbt'
import { loadResults } from '../lib/progress'
import ScoreRing from '../components/ScoreRing'
import { GRADIENTS } from '../theme'

const fadeUp = {
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: 'easeOut' as const },
}

export default function Progress() {
  const [stats, setStats] = useState<StatsPayload | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!remote) return
    getStats().then(setStats).catch((e) => setError(e.message))
  }, [])

  // Demo fallback: derive minimal stats from local results.
  const local = remote ? null : loadResults()
  const answered = stats?.totals.answered ?? local?.reduce((a, r) => a + r.total, 0) ?? 0
  const accuracy = stats?.totals.accuracy ??
    (local && answered ? Math.round((local.reduce((a, r) => a + r.score, 0) / answered) * 100) : 0)
  const streak = stats?.streak.current ?? 0
  const week = stats?.week ?? []
  const subjects = stats?.subjects ?? []
  const weak = stats?.weakTopics
  const recent = stats?.recentResults ?? []
  const maxWeek = Math.max(1, ...week.map((w) => w.count))

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 } }}>
      <motion.div {...fadeUp}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2, mb: 3 }}>
          <Box>
            <Typography variant="overline" color="text.secondary">Your progress</Typography>
            <Typography variant="h4" className="font-display" fontWeight={700}>
              Every answer counts toward test day
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Chip icon={<Whatshot />} label={`${streak}-day streak`} color={streak > 0 ? 'warning' : 'default'} />
            <Chip icon={<Timeline />} label={`${answered} answered`} variant="outlined" />
          </Box>
        </Box>
      </motion.div>

      {error && (
        <Card sx={{ mb: 3, bgcolor: '#fef2f2' }}>
          <CardContent>{error}</CardContent>
        </Card>
      )}

      <Grid container spacing={3}>
        {/* Score ring + totals */}
        <Grid item xs={12} md={4}>
          <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.05 }}>
            <Card sx={{ height: '100%', textAlign: 'center' }}>
              <CardContent sx={{ p: 3 }}>
                <ScoreRing value={accuracy} max={100} size={160} strokeWidth={14}
                  gradientFrom="#34d399" gradientTo="#059669"
                  label={`${accuracy}%`} sublabel="overall accuracy" />
                <Box sx={{ display: 'flex', justifyContent: 'center', gap: 3, mt: 2 }}>
                  <Box>
                    <Typography className="font-display" fontSize={30} fontWeight={700}>{stats?.totals.mockCount ?? 0}</Typography>
                    <Typography variant="caption" color="text.secondary">mocks taken</Typography>
                  </Box>
                  <Box>
                    <Typography className="font-display" fontSize={30} fontWeight={700}>{stats?.totals.bestPercent ?? 0}%</Typography>
                    <Typography variant="caption" color="text.secondary">best mock</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>

        {/* Weekly activity */}
        <Grid item xs={12} md={8}>
          <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.12 }}>
            <Card sx={{ height: '100%' }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" className="font-display">Activity — last 7 days</Typography>
                  <Chip label={`Longest streak ${stats?.streak.longest ?? 0}d`} size="small" variant="outlined" />
                </Box>
                {week.length === 0 ? (
                  <Typography color="text.secondary">Complete a session to light up your week.</Typography>
                ) : (
                  <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-end', height: 150 }}>
                    {week.map((d, i) => (
                      <Box key={i} sx={{ flex: 1, textAlign: 'center' }}>
                        <motion.div
                          initial={{ height: 6 }}
                          animate={{ height: Math.max(8, (d.count / maxWeek) * 130) }}
                          transition={{ duration: 0.6, delay: 0.2 + i * 0.05, ease: 'easeOut' }}
                          style={{ borderRadius: 10, background: d.count ? GRADIENTS.primary : '#e2e8f0', minHeight: 8 }}
                        />
                        <Typography variant="caption" color="text.secondary" fontWeight={700} display="block" mt={0.8}>{d.day}</Typography>
                        <Typography variant="caption" fontWeight={800} color={d.count ? 'primary.main' : 'text.disabled'}>{d.count}</Typography>
                      </Box>
                    ))}
                  </Box>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </Grid>

        {/* Subject accuracy */}
        <Grid item xs={12} md={7}>
          <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.2 }}>
            <Card sx={{ height: '100%' }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" className="font-display" mb={2}>Accuracy by subject</Typography>
                {subjects.length === 0 ? (
                  <Typography color="text.secondary">No answered questions yet — start a practice set.</Typography>
                ) : (
                  <Box sx={{ display: 'grid', gap: 1.8 }}>
                    {subjects.slice(0, 8).map((s) => (
                      <Box key={s.code}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography fontWeight={700} fontSize={14}>{s.name}</Typography>
                          <Typography fontWeight={700} fontSize={14} color={s.accuracy >= 70 ? 'success.main' : s.accuracy >= 50 ? 'warning.main' : 'error.main'}>
                            {s.accuracy}% <Typography component="span" variant="caption" color="text.secondary">({s.correct}/{s.total})</Typography>
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={s.accuracy}
                          sx={{ height: 8, borderRadius: 4, bgcolor: '#e2e8f0',
                            '& .MuiLinearProgress-bar': { borderRadius: 4, background: s.accuracy >= 70 ? '#059669' : s.accuracy >= 50 ? '#f59e0b' : '#dc2626' } }}
                        />
                      </Box>
                    ))}
                  </Box>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </Grid>

        {/* Weak topics — premium analytics gate */}
        <Grid item xs={12} md={5}>
          <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.28 }}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ p: 3, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <GppMaybe color="primary" />
                  <Typography variant="h6" className="font-display">Weakest topics</Typography>
                  {!stats?.advanced && remote && <Chip label="Premium" size="small" color="secondary" />}
                </Box>
                {stats?.advanced && weak && weak.length > 0 ? (
                  <Box sx={{ display: 'grid', gap: 1.2, flexGrow: 1 }}>
                    {weak.map((t) => (
                      <Box key={t.code} sx={{ display: 'flex', justifyContent: 'space-between', bgcolor: '#f8fafc', borderRadius: 2, px: 1.5, py: 1 }}>
                        <Box>
                          <Typography fontWeight={700} fontSize={14}>{t.name}</Typography>
                          <Typography variant="caption" color="text.secondary">{t.subject}</Typography>
                        </Box>
                        <Chip size="small" label={`${t.accuracy}%`} color={t.accuracy < 50 ? 'error' : 'warning'} />
                      </Box>
                    ))}
                  </Box>
                ) : stats?.advanced ? (
                  <Typography color="text.secondary" flexGrow={1}>Answer a few more questions per topic and your weak spots appear here.</Typography>
                ) : (
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography color="text.secondary" lineHeight={1.7}>
                      Premium analytics pinpoints the exact topics bleeding your score — ranked by how
                      much they cost you, with what to study next.
                    </Typography>
                  </Box>
                )}
                {!stats?.advanced && remote && (
                  <Button component={Link} to="/upgrade" variant="contained" sx={{ mt: 2 }} fullWidth>
                    Unlock advanced analytics
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </Grid>

        {/* Recent results */}
        <Grid item xs={12}>
          <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.35 }}>
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" className="font-display">Recent mock results</Typography>
                  <Button component={Link} to="/mock" size="small" startIcon={<EmojiEvents />}>Take a mock</Button>
                </Box>
                {recent.length === 0 ? (
                  <Typography color="text.secondary">No mocks yet — your results land here.</Typography>
                ) : (
                  <Box sx={{ display: 'grid', gap: 1.2 }}>
                    {recent.map((r) => (
                      <Box key={r.sessionId} component={Link} to={`/results/${r.sessionId}`}
                        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', textDecoration: 'none', color: 'inherit', bgcolor: '#f8fafc', borderRadius: 2, px: 2, py: 1.3, '&:hover': { bgcolor: '#eef2ff' } }}>
                        <Box>
                          <Typography fontWeight={700}>{r.score}/{r.total} · {r.percent}%</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {new Date(r.submittedAt).toLocaleString()} {r.auto ? '· auto-submitted' : ''}
                          </Typography>
                        </Box>
                        <Chip size="small" label={r.percent >= 70 ? 'Strong' : r.percent >= 50 ? 'Passing' : 'Keep going'}
                          color={r.percent >= 70 ? 'success' : r.percent >= 50 ? 'primary' : 'warning'} variant="outlined" />
                      </Box>
                    ))}
                  </Box>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
      </Grid>
    </Container>
  )
}
