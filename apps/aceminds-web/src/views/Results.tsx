'use client'

import { Alert, Box, Button, Card, CardContent, Chip, Container, Grid, Typography } from '@mui/material'
import AutoAwesome from '@mui/icons-material/AutoAwesome'
import Close from '@mui/icons-material/Close'
import EmojiEvents from '@mui/icons-material/EmojiEvents'
import Flag from '@mui/icons-material/Flag'
import Replay from '@mui/icons-material/Replay'
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link } from '../lib/router'
import { useParams } from 'next/navigation'
import { QUESTIONS, SUBJECTS, TOPICS } from '../lib/store'
import { track } from '../lib/analytics'
import { loadResults } from '../lib/progress'
import { getResult, reportQuestion, remote, type ResultDetail } from '../lib/cbt'
import ScoreRing from '../components/ScoreRing'
import { GRADIENTS, SHADOWS } from '../theme'
import { celebrate, subjectStyle } from '../lib/visuals'

function grade(pct: number) {
  if (pct >= 75) return { label: 'Excellent', emoji: '🏆', from: '#10b981', to: '#059669' }
  if (pct >= 50) return { label: 'Good', emoji: '💪', from: '#2563eb', to: '#4f46e5' }
  if (pct >= 30) return { label: 'Getting there', emoji: '📈', from: '#f59e0b', to: '#f97316' }
  return { label: 'Keep practising', emoji: '🔥', from: '#ef4444', to: '#dc2626' }
}

/** Wrong-question review row shared by server + local sources. */
function ReviewCard({
  stem,
  yourPick,
  correctText,
  explanation,
  bankCode,
}: {
  stem: string
  yourPick: string | null
  correctText: string
  explanation: string
  bankCode: string | null
}) {
  const [reported, setReported] = useState(false)
  return (
    <Card sx={{ borderLeft: '5px solid #dc2626' }}>
      <CardContent sx={{ p: 3 }}>
        <Typography sx={{ fontWeight: 600, lineHeight: 1.65 }}>{stem}</Typography>
        <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
          <Chip
            icon={<Close />}
            label={yourPick ? `Your pick: ${yourPick}` : 'Not answered'}
            size="small"
            color="error"
            variant="outlined"
          />
          <Chip
            label={`Answer: ${correctText}`}
            size="small"
            color="success"
            variant="filled"
            sx={{ fontWeight: 700 }}
          />
          {bankCode && !reported && (
            <Chip
              icon={<Flag />}
              label="Report issue"
              size="small"
              variant="outlined"
              onClick={async () => {
                try {
                  await reportQuestion(bankCode, 'wrong_answer')
                  setReported(true)
                } catch {
                  /* already reported or offline */
                }
              }}
              sx={{ cursor: 'pointer' }}
            />
          )}
          {reported && <Chip label="Reported — thank you!" size="small" color="success" variant="outlined" />}
        </Box>
        {explanation && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, lineHeight: 1.7 }}>
            💡 {explanation}
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}

export default function Results() {
  const id = String(useParams()?.id ?? '')
  const local = loadResults().find((r) => r.id === id)
  const [detail, setDetail] = useState<ResultDetail | null>(null)
  const [loaded, setLoaded] = useState(!remote)

  useEffect(() => {
    if (!remote || !id) {
      setLoaded(true)
      return
    }
    getResult(id)
      .then(setDetail)
      .catch(() => undefined)
      .finally(() => setLoaded(true))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    if (id) track('results_view')
  }, [id])

  const score = detail?.score ?? local?.score
  const total = detail?.total ?? local?.total
  const finishedAt = detail?.submittedAt ?? local?.finishedAt ?? new Date().toISOString()

  useEffect(() => {
    if (score !== undefined && total && score / total >= 0.5) void celebrate(score === total)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, loaded])

  if (!loaded) {
    return (
      <Container maxWidth="md" sx={{ py: 10, textAlign: 'center' }}>
        <Typography color="text.secondary">Loading result…</Typography>
      </Container>
    )
  }

  if (score === undefined || total === undefined || total === 0) {
    return (
      <Container maxWidth="md" sx={{ py: 10, textAlign: 'center' }}>
        <Typography variant="h4" className="font-display" fontWeight={700}>
          Result not found
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          This session may belong to another device or has been cleaned up.
        </Typography>
        <Button component={Link} to="/dashboard" variant="contained" sx={{ mt: 3 }}>
          Back to dashboard
        </Button>
      </Container>
    )
  }

  const pct = Math.round((score / total) * 100)
  const g = grade(pct)

  // Server source: rich per-question review. Local source: bank lookup by wrong ids.
  const serverWrong = (detail?.questions ?? []).filter((q) => !q.isCorrect)
  const localWrong = (local?.wrongQuestionIds ?? [])
    .map((qid) => QUESTIONS.find((q) => q.id === qid))
    .filter((q): q is (typeof QUESTIONS)[number] => Boolean(q))
  const useServer = serverWrong.length > 0 || (detail && detail.questions.length > 0)

  // Breakdown (local record only — server result-get focuses on review).
  const breakdown = new Map<string, { correct: number; total: number }>()
  if (local?.breakdown?.length) {
    for (const b of local.breakdown) breakdown.set(b.subjectCode.toLowerCase(), b)
  } else if (local?.kind === 'practice' && local.subjectId) {
    breakdown.set(local.subjectId, { correct: local.score, total: local.total })
  }

  const weakTopics = localWrong
    .map((q) => TOPICS.find((t) => t.id === q.topicId))
    .filter((t, i, a): t is (typeof TOPICS)[number] => Boolean(t) && a.indexOf(t) === i)

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      {/* ===== Score hero ===== */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <Card sx={{ overflow: 'hidden', boxShadow: SHADOWS.lift }}>
          <Box
            sx={{
              background: GRADIENTS.hero,
              color: 'white',
              p: { xs: 3, md: 4.5 },
              textAlign: 'center',
              position: 'relative',
              '&::after': {
                content: '""',
                position: 'absolute',
                inset: 0,
                backgroundImage: 'radial-gradient(rgba(255,255,255,.08) 1px, transparent 1px)',
                backgroundSize: '22px 22px',
              },
            }}
          >
            <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <Chip
                icon={<EmojiEvents />}
                label={`${(local?.kind ?? 'mock') === 'mock' ? 'MOCK EXAM' : 'PRACTICE'} RESULTS`}
                sx={{ bgcolor: 'rgba(245,158,11,.2)', color: '#fcd34d', border: '1px solid rgba(245,158,11,.45)', fontWeight: 800, letterSpacing: 1.5, mb: 2.5 }}
              />
              <Box sx={{ bgcolor: 'white', borderRadius: '50%', p: 1, boxShadow: '0 20px 50px -20px rgba(0,0,0,.6)' }}>
                <ScoreRing
                  value={score}
                  max={total}
                  size={200}
                  strokeWidth={16}
                  gradientFrom={g.from}
                  gradientTo={g.to}
                  label="Score"
                />
              </Box>
              <Typography variant="h4" className="font-display" fontWeight={700} sx={{ mt: 2.5 }}>
                {g.emoji} {g.label}!
              </Typography>
              <Typography sx={{ color: '#94a3b8', mt: 0.5 }}>
                {pct}% · {new Date(finishedAt).toLocaleString()}
                {detail?.auto ? ' · time expired' : ''}
              </Typography>
            </Box>
          </Box>

          <CardContent sx={{ p: { xs: 3, md: 4 } }}>
            <Grid container spacing={2.5}>
              {[
                { label: 'Correct', value: score, color: GRADIENTS.success, tint: '#ecfdf5', ink: '#047857' },
                { label: 'Incorrect', value: total - score, color: GRADIENTS.danger, tint: '#fef2f2', ink: '#b91c1c' },
                { label: 'Accuracy', value: `${pct}%`, color: GRADIENTS.primary, tint: '#eff6ff', ink: '#1d4ed8' },
              ].map((s, i) => (
                <Grid item xs={4} key={s.label}>
                  <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.08 }}>
                    <Box sx={{ bgcolor: s.tint, borderRadius: 3, py: 2.5, textAlign: 'center' }}>
                      <Typography className="font-display" sx={{ fontSize: 34, fontWeight: 700, color: s.ink, lineHeight: 1 }}>
                        {s.value}
                      </Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: s.ink, letterSpacing: 1 }}>
                        {s.label.toUpperCase()}
                      </Typography>
                    </Box>
                  </motion.div>
                </Grid>
              ))}
            </Grid>

            {weakTopics.length > 0 && (
              <Alert severity="info" icon={<AutoAwesome />} sx={{ mt: 3 }}>
                <strong>Focus next on:</strong> {weakTopics.map((t) => t.name).join(', ')}
              </Alert>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ===== Breakdown (when available) ===== */}
      {breakdown.size > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}>
          <Card sx={{ mt: 3 }}>
            <CardContent sx={{ p: 3.5 }}>
              <Typography variant="h6" className="font-display" gutterBottom>
                Breakdown by subject
              </Typography>
              <Box sx={{ display: 'grid', gap: 2, mt: 2 }}>
                {[...breakdown.entries()].map(([sid, v], i) => {
                  const s = SUBJECTS.find((x) => x.id === sid)
                  const ss = subjectStyle(sid)
                  const p = v.total ? Math.round((v.correct / v.total) * 100) : 0
                  return (
                    <Box key={sid}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 0.7 }}>
                        <Box sx={{ width: 26, height: 26, borderRadius: 1.5, background: ss.gradient, display: 'grid', placeItems: 'center' }}>
                          <ss.icon sx={{ color: 'white', fontSize: 15 }} />
                        </Box>
                        <Typography variant="body2" fontWeight={700}>
                          {s?.name ?? sid}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto', fontWeight: 800 }}>
                          {v.correct}/{v.total} ({p}%)
                        </Typography>
                      </Box>
                      <Box sx={{ height: 12, bgcolor: 'grey.100', borderRadius: 999, overflow: 'hidden' }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${p}%` }}
                          transition={{ duration: 0.8, delay: 0.35 + i * 0.1, ease: 'easeOut' }}
                          style={{ height: '100%', borderRadius: 999, background: p >= 50 ? GRADIENTS.success : GRADIENTS.amber }}
                        />
                      </Box>
                    </Box>
                  )
                })}
              </Box>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ===== Review misses ===== */}
      {(useServer ? serverWrong.length > 0 : localWrong.length > 0) && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mt: 4, mb: 2 }}>
            <Close sx={{ color: 'error.main' }} />
            <Typography variant="h6" className="font-display">
              Review your {useServer ? serverWrong.length : localWrong.length} miss
              {(useServer ? serverWrong.length : localWrong.length) > 1 ? 'es' : ''}
            </Typography>
          </Box>
          <Box sx={{ display: 'grid', gap: 2 }}>
            {useServer
              ? serverWrong.map((q, i) => (
                  <motion.div key={`${q.position}-${i}`} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.05 }}>
                    <ReviewCard
                      stem={q.stem}
                      yourPick={q.selectedLabel}
                      correctText={`${q.correctLabel}. ${q.options.find((o) => o.label === q.correctLabel)?.content ?? ''}`}
                      explanation={q.explanation}
                      bankCode={q.bankCode}
                    />
                  </motion.div>
                ))
              : localWrong.map((q, i) => (
                  <motion.div key={q.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.05 }}>
                    <ReviewCard
                      stem={q.stem}
                      yourPick={null}
                      correctText={`${String.fromCharCode(65 + q.correctIndex)}. ${q.options[q.correctIndex]}`}
                      explanation={q.explanation}
                      bankCode={q.id}
                    />
                  </motion.div>
                ))}
          </Box>
        </motion.div>
      )}

      {/* ===== CTAs ===== */}
      <Box sx={{ display: 'flex', gap: 2, mt: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Button component={Link} to="/practice" variant="contained" size="large" startIcon={<Replay />}>
          Practise weak topics
        </Button>
        <Button component={Link} to="/mock" variant="outlined" size="large">
          Another mock
        </Button>
        <Button component={Link} to="/dashboard" variant="outlined" size="large">
          Dashboard
        </Button>
      </Box>
    </Container>
  )
}
