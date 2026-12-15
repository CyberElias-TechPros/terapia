'use client'

// Theory practice: questions with no machine-checkable answer — essay questions, and
// objective questions whose answer key is not on file. The learner answers, opens the
// marking guide, and marks themselves. Nothing here counts toward scores or accuracy.
import { Alert, Box, Button, Card, CardContent, Chip, LinearProgress, TextField, Typography } from '@mui/material'
import CheckCircle from '@mui/icons-material/CheckCircle'
import Flag from '@mui/icons-material/Flag'
import Visibility from '@mui/icons-material/Visibility'
import { useEffect, useRef, useState } from 'react'
import { Link } from '../lib/router'
import { track } from '../lib/analytics'
import * as cbt from '../lib/cbt'
import { GRADIENTS } from '../theme'
import QuestionPictures from './QuestionPictures'
import type { SubjectStyle } from '../lib/visuals'

interface Props {
  subjectCode: string
  subjectLabel: string
  topicCode: string | null
  style: SubjectStyle
  onExit: () => void
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']
const LIMIT_TEXT =
  "You have opened today's free theory questions. More unlock at midnight — or upgrade for unlimited theory practice."

const RATINGS: { value: cbt.TheoryRating; label: string; color: 'success' | 'warning' | 'error' }[] = [
  { value: 'got_it', label: 'I got it', color: 'success' },
  { value: 'partly', label: 'Partly', color: 'warning' },
  { value: 'missed', label: 'I missed it', color: 'error' },
]

export default function TheorySession({ subjectCode, subjectLabel, topicCode, style, onExit }: Props) {
  const [questions, setQuestions] = useState<cbt.TheoryQuestion[] | null>(null)
  const [idx, setIdx] = useState(0)
  const [draft, setDraft] = useState('')
  const [reveal, setReveal] = useState<cbt.TheoryReveal | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [limitHit, setLimitHit] = useState(false)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [tally, setTally] = useState<Record<cbt.TheoryRating, number>>({ got_it: 0, partly: 0, missed: 0 })
  const [done, setDone] = useState(false)
  const [reported, setReported] = useState<Set<string>>(new Set())
  const [round, setRound] = useState(0)
  const guideRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let alive = true
    setQuestions(null)
    setError('')
    cbt
      .theoryStart({ subjectCode, topicCode: topicCode ?? undefined, limit: 5 })
      .then((res) => {
        if (!alive) return
        setQuestions(res.questions)
        setRemaining(res.remainingToday)
        setIdx(0)
        setDraft('')
        setReveal(null)
        setDone(false)
        track('theory_start', { subject: subjectCode, by_topic: Boolean(topicCode), questions: res.questions.length })
      })
      .catch((e) => {
        if (!alive) return
        const err = e as cbt.CbtError
        if (err?.code === 'theory_limit') {
          setLimitHit(true)
          track('quota_blocked', { kind: 'theory' })
        } else {
          setError(
            err?.code === 'unavailable'
              ? 'Theory practice is being switched on. Please try again later.'
              : err?.message || 'Could not load theory questions — check your connection and try again.',
          )
        }
        setQuestions([])
      })
    return () => {
      alive = false
    }
  }, [subjectCode, topicCode, round])

  const q = questions?.[idx]
  const total = questions?.length ?? 0
  const rated = tally.got_it + tally.partly + tally.missed

  async function showGuide() {
    if (!q || busy) return
    setBusy(true)
    setError('')
    try {
      const res = await cbt.theoryReveal(q.bankCode)
      setReveal(res)
      setRemaining(res.remainingToday)
      // Move keyboard and screen-reader users to what just appeared.
      setTimeout(() => guideRef.current?.focus(), 50)
    } catch (e) {
      const err = e as cbt.CbtError
      if (err?.code === 'theory_limit') {
        setLimitHit(true)
        track('quota_blocked', { kind: 'theory' })
      } else if (err?.code === 'not_found') {
        setError('This question is no longer available. Skip to the next one.')
      } else if (err?.code === 'in_open_mock') {
        setError('This question is in a mock exam you have not submitted yet, so its guide stays hidden. Skip it, or submit the mock first.')
      } else {
        setError(`${err?.message || "We couldn't open the marking guide."} Try again.`)
      }
    } finally {
      setBusy(false)
    }
  }

  function advance() {
    if (idx + 1 >= total) {
      setDone(true)
      track('theory_complete', { subject: subjectCode, rated })
      return
    }
    setIdx(idx + 1)
    setDraft('')
    setReveal(null)
    setError('')
  }

  async function rate(rating: cbt.TheoryRating) {
    if (busy) return
    setTally((t) => ({ ...t, [rating]: t[rating] + 1 }))
    if (reveal?.attemptId) {
      // The mark is the learner's own note; a failed save must not hold them up.
      cbt.theoryRate(reveal.attemptId, rating).catch((e) => console.error('theory rate failed', e))
    }
    advance()
  }

  async function report() {
    if (!q || reported.has(q.bankCode)) return
    try {
      await cbt.reportQuestion(q.bankCode, 'other', 'Reported from theory practice')
      setReported((r) => new Set(r).add(q.bankCode))
    } catch {
      setError("We couldn't send the report. Please try again.")
    }
  }

  if (questions === null) {
    return (
      <Typography color="text.secondary" role="status" sx={{ py: 4 }}>
        Loading theory questions…
      </Typography>
    )
  }

  if (limitHit) {
    return (
      <Box>
        <Alert
          severity="warning"
          role="alert"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" component={Link} to="/upgrade">
              Upgrade
            </Button>
          }
        >
          {LIMIT_TEXT}
        </Alert>
        <Button variant="outlined" onClick={onExit}>
          Back to topics
        </Button>
      </Box>
    )
  }

  if (total === 0) {
    return (
      <Box>
        <Alert severity={error ? 'error' : 'info'} role="alert" sx={{ mb: 2 }}>
          {error || 'There are no theory questions here yet — try another topic.'}
        </Alert>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          {error && (
            <Button variant="contained" onClick={() => setRound((r) => r + 1)}>
              Try again
            </Button>
          )}
          <Button variant="outlined" onClick={onExit}>
            Back to topics
          </Button>
        </Box>
      </Box>
    )
  }

  if (done) {
    return (
      <Card sx={{ overflow: 'hidden' }}>
        <Box sx={{ background: GRADIENTS.hero, py: 4, textAlign: 'center', color: 'white' }}>
          <Typography variant="overline" sx={{ color: '#94a3b8' }}>
            Theory practice complete
          </Typography>
          <Typography variant="h5" component="h1" className="font-display" fontWeight={700} sx={{ mt: 0.5 }}>
            {rated === 0 ? 'Session ended' : `You marked ${rated} answer${rated === 1 ? '' : 's'}`}
          </Typography>
        </Box>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap', mb: 2 }}>
            <Chip color="success" label={`${tally.got_it} got it`} />
            <Chip color="warning" label={`${tally.partly} partly`} />
            <Chip color="error" label={`${tally.missed} missed`} />
          </Box>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            These are your own marks. They are kept in your history but never change your scores or accuracy.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              onClick={() => {
                setTally({ got_it: 0, partly: 0, missed: 0 })
                setRound((r) => r + 1)
              }}
            >
              More theory questions
            </Button>
            <Button variant="outlined" onClick={onExit}>
              Back to topics
            </Button>
          </Box>
        </CardContent>
      </Card>
    )
  }

  if (!q) return null

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, gap: 1, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <Chip label={`${subjectLabel} · Theory`} size="small" sx={{ background: style.gradient, color: 'white', fontWeight: 800 }} />
          {remaining !== null && remaining >= 0 && (
            <Chip size="small" variant="outlined" label={`${remaining} left today`} color={remaining <= 2 ? 'warning' : 'default'} />
          )}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" color="text.secondary" fontWeight={700}>
            {idx + 1} / {total}
          </Typography>
          <Button size="small" color="inherit" onClick={() => (rated > 0 ? setDone(true) : onExit())} sx={{ minWidth: 0 }}>
            {rated > 0 ? 'End session' : 'Exit'}
          </Button>
        </Box>
      </Box>
      <LinearProgress variant="determinate" value={((idx + (reveal ? 1 : 0)) / total) * 100} sx={{ mb: 3, height: 12 }} />

      <Card sx={{ mb: 2.5, borderLeft: `5px solid ${style.ink}` }}>
        <CardContent sx={{ p: 3 }}>
          {q.topic && (
            <Typography variant="overline" color="text.secondary">
              {q.topic}
            </Typography>
          )}
          <Typography sx={{ fontWeight: 600, lineHeight: 1.7, fontSize: 17, whiteSpace: 'pre-wrap' }}>{q.stem}</Typography>
          <QuestionPictures key={q.bankCode} pictures={q.pictures} />
          {q.options.length > 0 && (
            <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2, display: 'grid', gap: 1 }}>
              {q.options.map((opt, i) => (
                <Box component="li" key={i} sx={{ display: 'flex', gap: 1.5, p: 1.25, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                  <Typography fontWeight={800} color="text.secondary">
                    {LETTERS[i] ?? i + 1}
                  </Typography>
                  <Typography>{opt}</Typography>
                </Box>
              ))}
            </Box>
          )}
        </CardContent>
      </Card>

      {q.options.length > 0 && !reveal && (
        <Alert severity="info" sx={{ mb: 2 }}>
          We do not have the official answer to this question on file yet, so it is not scored. Work it out, then
          compare with the notes.
        </Alert>
      )}

      <TextField
        label="Your answer (optional — for your eyes only, not saved)"
        multiline
        minRows={q.options.length > 0 ? 2 : 4}
        fullWidth
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        disabled={Boolean(reveal)}
        sx={{ mb: 2 }}
      />

      {error && (
        <Alert severity="error" role="alert" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {!reveal ? (
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <Button variant="contained" size="large" startIcon={<Visibility />} onClick={() => void showGuide()} disabled={busy} sx={{ flex: 1, py: 1.4 }}>
            {busy ? 'Opening…' : q.hasGuide ? 'Show marking guide' : 'Show what we have'}
          </Button>
          <Button variant="outlined" size="large" onClick={advance} disabled={busy}>
            Skip
          </Button>
        </Box>
      ) : (
        <Box>
          <Card ref={guideRef} tabIndex={-1} sx={{ mb: 2, bgcolor: '#f0fdf4', border: '1px solid #bbf7d0', outline: 'none' }} aria-live="polite">
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <CheckCircle sx={{ color: '#15803d' }} />
                <Typography fontWeight={800} color="#166534">
                  {reveal.answer ? 'Answer' : 'Marking guide'}
                </Typography>
              </Box>
              {reveal.answer && (
                <Typography sx={{ mb: reveal.guide ? 1.5 : 0, fontWeight: 700 }}>
                  {reveal.answer.label}. {reveal.answer.content}
                </Typography>
              )}
              {reveal.guide ? (
                <Typography sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{reveal.guide}</Typography>
              ) : (
                !reveal.answer && (
                  <Typography color="text.secondary">
                    No marking guide has been written for this question yet. Check your answer against your notes or
                    textbook, then mark yourself honestly.
                  </Typography>
                )
              )}
            </CardContent>
          </Card>
          <Typography fontWeight={800} sx={{ mb: 1 }}>
            How did you do?
          </Typography>
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, mb: 1.5 }}>
            {RATINGS.map((r) => (
              <Button key={r.value} variant="contained" color={r.color} size="large" onClick={() => void rate(r.value)} sx={{ py: 1.3 }}>
                {r.label}
              </Button>
            ))}
          </Box>
          <Button size="small" color="inherit" startIcon={<Flag />} onClick={() => void report()} disabled={reported.has(q.bankCode)}>
            {reported.has(q.bankCode) ? 'Reported — thank you' : 'Report a problem with this question'}
          </Button>
        </Box>
      )}
    </Box>
  )
}
