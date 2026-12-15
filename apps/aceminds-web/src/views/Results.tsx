'use client'

import { Alert, Box, Button, Card, CardContent, Chip, Container, Grid, Menu, MenuItem, Typography } from '@mui/material'
import AutoAwesome from '@mui/icons-material/AutoAwesome'
import Close from '@mui/icons-material/Close'
import EmojiEvents from '@mui/icons-material/EmojiEvents'
import Flag from '@mui/icons-material/Flag'
import Replay from '@mui/icons-material/Replay'
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link } from '../lib/router'
import { useParams } from 'next/navigation'
import { QUESTIONS, TOPICS, formatTarget, getExam, getSubject, getSubjectByCode, mockChange, scoreOutOf400, subjectName } from '../lib/store'
import { useAuth } from '../lib/auth'
import { track } from '../lib/analytics'
import { loadLocalMistakes, loadResults } from '../lib/progress'
import { getResult, reportQuestion, remote, type CbtError, type QuestionPicture, type ResultDetail } from '../lib/cbt'
import QuestionPictures from '../components/QuestionPictures'
import ScoreRing from '../components/ScoreRing'
import ShareResult from '../components/ShareResult'
import { GRADIENTS, SHADOWS } from '../theme'
import { celebrate, subjectStyle } from '../lib/visuals'

function grade(pct: number) {
  if (pct >= 75) return { label: 'Excellent', emoji: '🏆', from: '#10b981', to: '#059669' }
  if (pct >= 50) return { label: 'Good', emoji: '💪', from: '#2563eb', to: '#4f46e5' }
  if (pct >= 30) return { label: 'Getting there', emoji: '📈', from: '#f59e0b', to: '#f97316' }
  return { label: 'Keep practising', emoji: '🔥', from: '#ef4444', to: '#dc2626' }
}

const REPORT_REASONS: { value: string; label: string }[] = [
  { value: 'wrong_answer', label: 'The marked answer is wrong' },
  { value: 'typo', label: 'Typo or missing text / diagram' },
  { value: 'unclear', label: 'The question is unclear' },
  { value: 'duplicate', label: 'Duplicate question' },
  { value: 'other', label: 'Something else' },
]

/** Question review row shared by server + local sources. */
function ReviewCard({
  number,
  stem,
  pictures,
  yourPick,
  correctText,
  explanation,
  bankCode,
  correct = false,
  paper,
}: {
  number?: number
  stem: string
  pictures?: QuestionPicture[]
  yourPick: string | null
  correctText: string
  explanation: string
  bankCode: string | null
  correct?: boolean
  paper?: string | null
}) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  async function send(reason: string) {
    if (!bankCode) return
    setAnchor(null)
    setState('sending')
    try {
      await reportQuestion(bankCode, reason)
      setState('sent')
    } catch {
      setState('failed')
    }
  }

  return (
    <Card sx={{ borderLeft: `5px solid ${correct ? '#059669' : '#dc2626'}` }}>
      <CardContent sx={{ p: 3 }}>
        {(number || paper) && (
          <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ display: 'block', mb: 0.5 }}>
            {[number ? `Question ${number}` : null, paper].filter(Boolean).join(' · ')}
          </Typography>
        )}
        <Typography sx={{ fontWeight: 600, lineHeight: 1.65, whiteSpace: 'pre-line' }}>{stem}</Typography>
        <QuestionPictures pictures={pictures} compact />
        <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
          {!correct && (
            <Chip
              icon={<Close />}
              label={yourPick ? `Your pick: ${yourPick}` : 'Not answered'}
              size="small"
              color="error"
              variant="outlined"
            />
          )}
          <Chip
            label={`${correct ? 'You got it' : 'Answer'}: ${correctText}`}
            size="small"
            color="success"
            variant="filled"
            sx={{ fontWeight: 700, height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal', py: 0.4 } }}
          />
          {bankCode && remote && (state === 'idle' || state === 'failed') && (
            <Chip
              icon={<Flag />}
              label={state === 'failed' ? "Couldn't send — try again" : 'Report issue'}
              size="small"
              variant="outlined"
              color={state === 'failed' ? 'warning' : 'default'}
              onClick={(e) => setAnchor(e.currentTarget)}
              aria-haspopup="menu"
              sx={{ cursor: 'pointer' }}
            />
          )}
          {state === 'sending' && <Chip label="Sending…" size="small" variant="outlined" />}
          {state === 'sent' && <Chip label="Reported — thank you!" size="small" color="success" variant="outlined" />}
        </Box>
        <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
          {REPORT_REASONS.map((r) => (
            <MenuItem key={r.value} onClick={() => void send(r.value)}>
              {r.label}
            </MenuItem>
          ))}
        </Menu>
        {explanation && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, lineHeight: 1.7 }}>
            💡 {explanation}
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}

type LoadState = 'loading' | 'ready' | 'in_progress' | 'error'

export default function Results() {
  const id = String(useParams()?.id ?? '')
  const { profile } = useAuth()
  const exam = getExam(profile?.examType)
  const local = loadResults().find((r) => r.id === id)
  const [detail, setDetail] = useState<ResultDetail | null>(null)
  const [load, setLoad] = useState<LoadState>(remote ? 'loading' : 'ready')
  const [attempt, setAttempt] = useState(0)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    // Practice sets are kept on the device only; mocks live on the server.
    if (!remote || !id || id.startsWith('p-') || id.startsWith('local-')) {
      setLoad('ready')
      return
    }
    let alive = true
    setLoad('loading')
    getResult(id)
      .then((d) => {
        if (!alive) return
        setDetail(d)
        setLoad('ready')
      })
      .catch((e) => {
        if (!alive) return
        const code = (e as CbtError)?.code
        if (code === 'still_in_progress') setLoad('in_progress')
        // Not found / not yours: fall through to whatever this device recorded.
        else if (code === 'not_found' || code === 'bad_request') setLoad('ready')
        else setLoad(local ? 'ready' : 'error')
      })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, attempt])

  useEffect(() => {
    if (id) track('results_view')
  }, [id])

  const score = detail?.score ?? local?.score
  const total = detail?.total ?? local?.total
  const finishedAt = detail?.submittedAt ?? local?.finishedAt ?? new Date().toISOString()

  useEffect(() => {
    if (load === 'ready' && score !== undefined && total && score / total >= 0.5) void celebrate(score === total)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, load])

  if (load === 'loading') {
    return (
      <Container maxWidth="md" sx={{ py: 10, textAlign: 'center' }} role="status">
        <Typography color="text.secondary">Loading result…</Typography>
      </Container>
    )
  }

  if (load === 'in_progress') {
    return (
      <Container maxWidth="md" sx={{ py: 10, textAlign: 'center' }}>
        <Typography variant="h4" component="h1" className="font-display" fontWeight={700}>
          This mock is still running
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Answers and scores are shown once you submit it or the time runs out.
        </Typography>
        <Button component={Link} to="/mock" variant="contained" sx={{ mt: 3 }}>
          Go back to the mock
        </Button>
      </Container>
    )
  }

  if (load === 'error') {
    return (
      <Container maxWidth="md" sx={{ py: 10, textAlign: 'center' }} role="alert">
        <Typography variant="h4" component="h1" className="font-display" fontWeight={700}>
          We couldn&apos;t load this result
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Your score is saved. Check your connection and try again.
        </Typography>
        <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center', mt: 3, flexWrap: 'wrap' }}>
          <Button variant="contained" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </Button>
          <Button component={Link} to="/dashboard" variant="outlined">
            Back to dashboard
          </Button>
        </Box>
      </Container>
    )
  }

  if (score === undefined || total === undefined || total === 0) {
    return (
      <Container maxWidth="md" sx={{ py: 10, textAlign: 'center' }}>
        <Typography variant="h4" component="h1" className="font-display" fontWeight={700}>
          Result not found
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          This result does not exist or belongs to another account. Your own results are listed on the Progress page.
        </Typography>
        <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center', mt: 3, flexWrap: 'wrap' }}>
          <Button component={Link} to="/progress" variant="contained">
            See my results
          </Button>
          <Button component={Link} to="/dashboard" variant="outlined">
            Back to dashboard
          </Button>
        </Box>
      </Container>
    )
  }

  const pct = Math.round((score / total) * 100)
  const g = grade(pct)

  // Server source: rich per-question review. Local source: bank lookup by wrong ids.
  const serverAll = detail?.questions ?? []
  const serverWrong = serverAll.filter((q) => !q.isCorrect)
  const localWrong = (local?.wrongQuestionIds ?? [])
    .map((qid) => QUESTIONS.find((q) => q.id === qid))
    .filter((q): q is (typeof QUESTIONS)[number] => Boolean(q))
  const useServer = serverAll.length > 0
  const reviewList = useServer ? (showAll ? serverAll : serverWrong) : []
  const missCount = useServer ? serverWrong.length : localWrong.length
  const isMock = Boolean(detail) || (local?.kind ?? 'mock') === 'mock'

  // Per-paper breakdown: the server's copy works on any device; this device's record is the fallback.
  const breakdown: { key: string; name: string; styleId: string | null; correct: number; total: number }[] = []
  const pushPaper = (codeOrId: string, fallbackName: string, correct: number, total: number) => {
    const subject = getSubjectByCode(codeOrId) ?? getSubject(codeOrId.toLowerCase())
    breakdown.push({
      key: codeOrId,
      name: subject ? subjectName(subject, exam) : fallbackName,
      styleId: subject?.id ?? null,
      correct,
      total,
    })
  }
  if (detail?.breakdown?.length) {
    for (const b of detail.breakdown) pushPaper(b.subjectCode, b.subjectName, b.correct, b.total)
  } else if (local?.breakdown?.length) {
    for (const b of local.breakdown) pushPaper(b.subjectCode, b.subjectCode === 'MISC' ? 'General' : b.subjectCode, b.correct, b.total)
  } else if (local?.kind === 'practice' && local.subjectId) {
    pushPaper(local.subjectId, 'Practice', local.score, local.total)
  }

  // UTME is reported out of 400: four papers, each scaled to 100. Shown only for a full
  // four-paper mock, and labelled an estimate — JAMB's own scaling is not public.
  const papers = breakdown.filter((b) => b.total > 0 && b.key !== 'MISC')
  const paperScores = breakdown.map((b) => ({ subjectCode: b.key.toUpperCase() === 'MISC' ? 'MISC' : b.key, correct: b.correct, total: b.total }))
  const utmeScore = isMock ? scoreOutOf400(exam, paperScores) : null
  const target = profile?.targetScore ?? 0

  // Against the mock before this one (server results only).
  const change = isMock && detail?.previous ? mockChange(exam, { score, total, breakdown: paperScores }, detail.previous) : null

  // Wrong answers of this result that are still on the learner's mistakes list.
  const retryCount = detail
    ? detail.retryable ?? 0
    : remote
      ? 0
      : (() => {
          const open = loadLocalMistakes()
          return (local?.wrongQuestionIds ?? []).filter((code) => open[code]).length
        })()
  const retryLink = detail ? `/practice?mistakes=1&session=${encodeURIComponent(detail.sessionId)}` : '/practice?mistakes=1'

  const weakest = [...papers].filter((b) => b.styleId).sort((a, b) => a.correct / a.total - b.correct / b.total)[0] ?? null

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
                label={`${isMock ? 'MOCK EXAM' : 'PRACTICE'} RESULTS`}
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
              <Typography variant="h4" component="h1" className="font-display" fontWeight={700} sx={{ mt: 2.5 }}>
                {g.emoji} {g.label}!
              </Typography>
              <Typography sx={{ color: '#94a3b8', mt: 0.5 }}>
                {pct}% · {new Date(finishedAt).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}
                {detail?.auto ? ' · time expired' : ''}
              </Typography>
              {change && (
                <Chip
                  size="small"
                  label={`${change.text} ${change.delta === 0 ? 'as' : 'on'} your previous mock`}
                  sx={{
                    mt: 1.2,
                    fontWeight: 800,
                    color: change.delta > 0 ? '#bbf7d0' : change.delta < 0 ? '#fecaca' : '#e2e8f0',
                    bgcolor: change.delta > 0 ? 'rgba(16,185,129,.2)' : change.delta < 0 ? 'rgba(239,68,68,.2)' : 'rgba(148,163,184,.2)',
                    border: '1px solid',
                    borderColor: change.delta > 0 ? 'rgba(16,185,129,.5)' : change.delta < 0 ? 'rgba(239,68,68,.5)' : 'rgba(148,163,184,.5)',
                  }}
                />
              )}
              {utmeScore !== null && (
                <Typography sx={{ color: '#fcd34d', mt: 1, fontWeight: 700 }}>
                  Estimated UTME score: {utmeScore} / 400
                  {target >= 100 && (
                    <Box component="span" sx={{ color: '#cbd5e1', fontWeight: 500 }}>
                      {' '}
                      · your target is {formatTarget(exam, target)}
                      {utmeScore >= target ? ' — reached' : ` — ${target - utmeScore} to go`}
                    </Box>
                  )}
                </Typography>
              )}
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

            {retryCount > 0 && (
              <Box
                sx={{
                  mt: 3,
                  p: 2,
                  borderRadius: 3,
                  bgcolor: '#fffbeb',
                  border: '1px solid #fde68a',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  flexWrap: 'wrap',
                }}
              >
                <Box sx={{ flex: '1 1 220px' }}>
                  <Typography fontWeight={800}>
                    Retry your {retryCount} wrong answer{retryCount === 1 ? '' : 's'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    The same questions again, marked one at a time. Each one you get right comes off your mistakes list.
                  </Typography>
                </Box>
                <Button
                  component={Link}
                  to={retryLink}
                  variant="contained"
                  color="secondary"
                  startIcon={<Replay />}
                >
                  Retry {retryCount > 10 ? 'the first 10' : 'them'} now
                </Button>
              </Box>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ===== Breakdown (when available) ===== */}
      {breakdown.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}>
          <Card sx={{ mt: 3 }}>
            <CardContent sx={{ p: 3.5 }}>
              <Typography variant="h6" component="h2" className="font-display" gutterBottom>
                Breakdown by subject
              </Typography>
              <Box sx={{ display: 'grid', gap: 2, mt: 2 }}>
                {breakdown.map((v, i) => {
                  const ss = subjectStyle(v.styleId)
                  const p = v.total ? Math.round((v.correct / v.total) * 100) : 0
                  return (
                    <Box key={v.key}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 0.7 }}>
                        <Box sx={{ width: 26, height: 26, borderRadius: 1.5, background: ss.gradient, display: 'grid', placeItems: 'center' }}>
                          <ss.icon sx={{ color: 'white', fontSize: 15 }} />
                        </Box>
                        <Typography variant="body2" fontWeight={700}>
                          {v.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto', fontWeight: 800 }}>
                          {v.correct}/{v.total} ({p}%)
                        </Typography>
                      </Box>
                      <Box sx={{ height: 12, bgcolor: 'grey.100', borderRadius: 999, overflow: 'hidden' }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${p}%` }}
                          transition={{ duration: 0.8, delay: 0.35 + Math.min(i, 6) * 0.1, ease: 'easeOut' }}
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

      {/* ===== Review ===== */}
      {(missCount > 0 || useServer) && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mt: 4, mb: 2, flexWrap: 'wrap' }}>
            {!showAll && <Close sx={{ color: 'error.main' }} />}
            <Typography variant="h6" component="h2" className="font-display">
              {showAll
                ? `All ${serverAll.length} questions`
                : missCount === 0
                  ? 'No misses — a clean sheet'
                  : `Review your ${missCount} miss${missCount > 1 ? 'es' : ''}`}
            </Typography>
            {useServer && (
              <Button size="small" onClick={() => setShowAll((v) => !v)} sx={{ ml: 'auto' }}>
                {showAll ? 'Show misses only' : 'Show every question'}
              </Button>
            )}
          </Box>
          <Box sx={{ display: 'grid', gap: 2 }}>
            {useServer
              ? reviewList.map((q) => (
                  <ReviewCard
                    key={q.position}
                    number={q.position}
                    paper={q.subjectName}
                    stem={q.stem}
                    pictures={q.pictures}
                    correct={q.isCorrect}
                    yourPick={
                      q.selectedLabel
                        ? `${q.selectedLabel}. ${q.options.find((o) => o.label === q.selectedLabel)?.content ?? ''}`
                        : null
                    }
                    correctText={
                      q.correctLabel
                        ? `${q.correctLabel}. ${q.options.find((o) => o.label === q.correctLabel)?.content ?? ''}`
                        : 'not on record'
                    }
                    explanation={q.explanation}
                    bankCode={q.bankCode}
                  />
                ))
              : localWrong.map((q) => {
                  const pick = local?.picks?.[q.id]
                  return (
                    <ReviewCard
                      key={q.id}
                      stem={q.stem}
                      pictures={q.pictures}
                      yourPick={typeof pick === 'number' ? `${String.fromCharCode(65 + pick)}. ${q.options[pick] ?? ''}` : null}
                      correctText={`${String.fromCharCode(65 + q.correctIndex)}. ${q.options[q.correctIndex]}`}
                      explanation={q.explanation}
                      bankCode={q.id}
                    />
                  )
                })}
          </Box>
        </motion.div>
      )}

      {/* ===== CTAs ===== */}
      <Box sx={{ display: 'flex', gap: 2, mt: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Button
          component={Link}
          to={weakest?.styleId ? `/practice?subject=${weakest.styleId}` : '/practice'}
          variant={retryCount > 0 ? 'outlined' : 'contained'}
          size="large"
          startIcon={<Replay />}
        >
          {weakest ? `Practise ${weakest.name}` : 'Practise weak topics'}
        </Button>
        <Button component={Link} to="/mock" variant="outlined" size="large">
          Another mock
        </Button>
        <Button component={Link} to="/dashboard" variant="outlined" size="large">
          Dashboard
        </Button>
        <ShareResult
          what={isMock ? `a ${exam.label} mock exam` : 'a practice set'}
          headline={utmeScore !== null ? `${utmeScore} out of 400 (estimated)` : `${pct}%`}
        />
      </Box>
    </Container>
  )
}
