'use client'

import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Card,
  CardContent,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Typography,
} from '@mui/material'
import CheckCircle from '@mui/icons-material/CheckCircle'
import Flag from '@mui/icons-material/Flag'
import GppMaybe from '@mui/icons-material/GppMaybe'
import HelpOutline from '@mui/icons-material/HelpOutline'
import Schedule from '@mui/icons-material/Schedule'
import { motion } from 'framer-motion'
import { visuallyHidden } from '@mui/utils'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from '../lib/router'
import { MOCK_TEMPLATE, QUESTIONS } from '../lib/store'
import { track } from '../lib/analytics'
import {
  clearExamState,
  loadExamState,
  saveExamState,
  saveResult,
  type ExamState,
} from '../lib/progress'
import * as cbt from '../lib/cbt'
import { GRADIENTS, SHADOWS } from '../theme'

function formatTime(sec: number) {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
}

/** "2 hours", "1 hr 30 min", "20 minutes". */
function formatDuration(sec: number) {
  const mins = Math.round(sec / 60)
  if (mins < 60) return `${mins} minutes`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${h} hour${h === 1 ? '' : 's'}` : `${h} hr ${m} min`
}

/** Contiguous runs of questions that share a paper, in exam order. */
function buildSections(keys: string[], subjects: Record<string, string> | undefined) {
  const sections: { name: string; start: number; end: number }[] = []
  if (!subjects) return sections
  keys.forEach((key, i) => {
    const name = subjects[key]
    if (!name) return
    const last = sections[sections.length - 1]
    if (last && last.name === name && last.end === i - 1) last.end = i
    else sections.push({ name, start: i, end: i })
  })
  // Only meaningful when every question belongs to a paper.
  const covered = sections.reduce((n, x) => n + (x.end - x.start + 1), 0)
  return covered === keys.length ? sections : []
}

const RULES = [
  { icon: Schedule, text: 'Countdown timer — auto-submit when time expires' },
  { icon: CheckCircle, text: 'Autosaves every answer — resume anytime' },
  { icon: Flag, text: 'Flag tricky questions and come back to them' },
  { icon: GppMaybe, text: 'Scores reveal only after you submit — like the real hall' },
]

export default function MockExam() {
  const navigate = useNavigate()
  const [exam, setExam] = useState<ExamState | null>(() => loadExamState())
  const [started, setStarted] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [now, setNow] = useState(Date.now())
  const [qIdx, setQIdx] = useState(0)
  const [error, setError] = useState('')
  const [limitHit, setLimitHit] = useState(false)
  const [busy, setBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  // undefined = loading, null = unknown (older server / offline) → neutral card.
  const [info, setInfo] = useState<cbt.MockInfo | null | undefined>(undefined)
  const [blocked, setBlocked] = useState('')

  useEffect(() => {
    if (started) return
    let alive = true
    cbt
      .mockInfo()
      .then((i) => alive && setInfo(i))
      .catch((e) => {
        if (!alive) return
        setInfo(null)
        setBlocked(e instanceof Error ? e.message : '')
      })
    return () => {
      alive = false
    }
  }, [started])

  const sections = useMemo(() => (exam ? buildSections(exam.questionKeys, exam.subjects) : []), [exam])

  const questions = useMemo(
    () =>
      exam
        ? exam.questionKeys.map((key) => ({
            key,
            bankCode: exam.bankCodes[key],
            stem: exam.stems[key],
            options: exam.options[key],
          }))
        : [],
    [exam],
  )
  const current = questions[qIdx]

  // Server-generated deadline (remote) or local clock (demo).
  const remaining = exam
    ? Math.max(0, Math.floor((new Date(exam.expiresAt).getTime() - now) / 1000))
    : 0

  useEffect(() => {
    if (!started || !exam) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [started, exam])

  // Keyboard shortcuts, as in the real CBT hall: A–E answer, N next, P previous.
  useEffect(() => {
    if (!started || !exam || confirmSubmit) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return
      const k = e.key.toLowerCase()
      if (k === 'n') setQIdx((i) => Math.min(i + 1, exam.questionKeys.length - 1))
      else if (k === 'p') setQIdx((i) => Math.max(i - 1, 0))
      else if (k.length === 1 && k >= 'a' && k <= 'e') {
        const choice = k.charCodeAt(0) - 97
        if (current && choice < current.options.length) answer(choice)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, exam, current, confirmSubmit])

  // Auto-submit on expiry (CBT engine rule).
  useEffect(() => {
    if (exam && started && remaining === 0 && !exam.submittedAt) void submit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, started, exam])

  async function startNew() {
    setError('')
    setLimitHit(false)
    setBusy(true)
    try {
      const s = await cbt.mockStart()
      const state: ExamState = {
        sessionId: s.sessionId,
        isRemote: cbt.remote,
        templateId: MOCK_TEMPLATE.id,
        title: info?.title,
        subjects: Object.fromEntries(
          s.questions.filter((q) => q.subjectName).map((q) => [q.key, q.subjectName as string]),
        ),
        questionKeys: s.questions.map((q) => q.key),
        bankCodes: Object.fromEntries(s.questions.map((q) => [q.key, q.bankCode])),
        stems: Object.fromEntries(s.questions.map((q) => [q.key, q.stem])),
        options: Object.fromEntries(s.questions.map((q) => [q.key, q.options])),
        answers: Object.fromEntries(s.questions.map((q) => [q.key, s.answers[q.key] ?? null])),
        flagged: [],
        startedAt: new Date().toISOString(),
        expiresAt: s.expiresAt,
        submittedAt: null,
      }
      setExam(state)
      saveExamState(state)
      setQIdx(0)
      setNow(Date.now())
      setStarted(true)
      track('mock_start', { questions: s.questions.length })
    } catch (e) {
      const err = e as cbt.CbtError
      setError(err?.message ?? 'Could not start the mock')
      if (err?.code === 'mock_limit') {
        setLimitHit(true)
        track('quota_blocked', { kind: 'mock' })
      }
    } finally {
      setBusy(false)
    }
  }

  async function resume() {
    setError('')
    setBusy(true)
    try {
      if (exam?.isRemote) {
        // Server is the source of truth for resume (answers + deadline).
        const s = await cbt.mockRestore()
        if (!s) {
          clearExamState()
          setExam(null)
          setError('Your previous session is no longer active.')
          setBusy(false)
          return
        }
        const state: ExamState = {
          ...(exam as ExamState),
          sessionId: s.sessionId,
          expiresAt: s.expiresAt,
          answers: Object.fromEntries(
            exam.questionKeys.map((k) => [k, s.answers[k] ?? exam.answers[k] ?? null]),
          ),
        }
        setExam(state)
        saveExamState(state)
      }
      setNow(Date.now())
      setStarted(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not resume the mock')
    } finally {
      setBusy(false)
    }
  }

  function answer(choice: number) {
    if (!exam || !current) return
    const next: ExamState = {
      ...exam,
      answers: { ...exam.answers, [current.key]: choice },
    }
    setExam(next)
    saveExamState(next)
    if (next.isRemote) {
      // Progressive autosave to server (fire-and-forget; local copy is authoritative for UI).
      void cbt
        .answerRemote(next.sessionId, current.key, choice)
        .then((r) => {
          if (r.expired) void submit()
        })
        .catch((e) => console.error('autosave failed', e))
    }
  }

  function toggleFlag(key: string) {
    if (!exam) return
    const flagged = exam.flagged.includes(key)
      ? exam.flagged.filter((f) => f !== key)
      : [...exam.flagged, key]
    const next = { ...exam, flagged }
    setExam(next)
    saveExamState(next)
  }

  async function submit() {
    if (!exam || exam.submittedAt || submitting) return
    setSubmitting(true)
    setError('')
    const closedAt = new Date().toISOString()
    const closed: ExamState = { ...exam, submittedAt: closedAt }

    let score = 0
    let wrong: string[] = []
    let breakdown: { subjectCode: string; correct: number; total: number }[] | undefined

    try {
      if (exam.isRemote) {
        // Server-side scoring — idempotent, deadline-aware.
        const outcome = await cbt.submitRemote(exam.sessionId)
        score = outcome.score
        wrong = outcome.wrongBankCodes
        breakdown = outcome.breakdown
      } else {
        // Local scoring for demo mode (bank answers stay on device).
        for (const key of exam.questionKeys) {
          const bankCode = exam.bankCodes[key]
          const q = QUESTIONS.find((x) => x.id === bankCode)
          if (q && exam.answers[key] === q.correctIndex) score += 1
          else wrong.push(bankCode)
        }
      }
    } catch (e) {
      setConfirmSubmit(false)
      setSubmitting(false)
      setError(
        `We couldn't submit your exam${e instanceof Error && e.message ? ` (${e.message})` : ''}. Your answers are saved — check your connection and press Submit again.`,
      )
      return
    }

    saveResult({
      id: exam.sessionId,
      kind: 'mock',
      subjectId: null,
      score,
      total: exam.questionKeys.length,
      wrongQuestionIds: wrong,
      finishedAt: closedAt,
      breakdown,
    })
    setExam(closed)
    clearExamState()
    setStarted(false)
    track('mock_complete', { score, total: exam.questionKeys.length })
    navigate(`/results/${exam.sessionId}`)
  }

  const answeredCount = exam
    ? exam.questionKeys.filter((k) => exam.answers[k] !== null && exam.answers[k] !== undefined).length
    : 0
  const lowTime = remaining <= 60
  const examTitle = exam?.title ?? info?.title ?? MOCK_TEMPLATE.title
  const currentSection = sections.find((sec) => qIdx >= sec.start && qIdx <= sec.end) ?? null
  // With papers, the navigator shows one paper at a time (a 180-tile wall is unusable on a phone).
  const navRange = currentSection ?? { start: 0, end: questions.length - 1 }

  // ============ PRE-START ============
  if (!started || !exam) {
    const saved = loadExamState()
    return (
      <Container maxWidth="sm" sx={{ py: { xs: 3, md: 5 } }}>
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
          <Card sx={{ overflow: 'hidden' }}>
            <Box sx={{ background: GRADIENTS.hero, color: 'white', p: 4, textAlign: 'center', position: 'relative' }}>
              <Box sx={{ width: 72, height: 72, borderRadius: 3, background: GRADIENTS.amber, display: 'grid', placeItems: 'center', mx: 'auto', mb: 2, boxShadow: SHADOWS.amber }}>
                <Schedule sx={{ fontSize: 38, color: '#111827' }} />
              </Box>
              <Typography variant="h5" component="h1" className="font-display" fontWeight={700}>
                {info?.title ?? 'Mock exam'}
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, mt: 2, flexWrap: 'wrap', minHeight: 32 }}>
                {info && (
                  <>
                    <Chip label={`${info.questionCount} questions`} sx={{ bgcolor: 'rgba(255,255,255,.14)', color: 'white', fontWeight: 700 }} />
                    <Chip label={formatDuration(info.durationSeconds)} sx={{ bgcolor: 'rgba(255,255,255,.14)', color: 'white', fontWeight: 700 }} />
                  </>
                )}
                <Chip label={cbt.remote ? 'Server-timed' : 'Demo-timed'} sx={{ bgcolor: 'rgba(245,158,11,.25)', color: '#fcd34d', fontWeight: 700 }} />
              </Box>
            </Box>
            <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
              {info && info.sections.length > 0 && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle2" component="h2" fontWeight={800} gutterBottom>
                    Your papers
                  </Typography>
                  <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 0.75 }}>
                    {info.sections.map((sec) => (
                      <Box
                        component="li"
                        key={sec.code}
                        sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.9, px: 1.5, borderRadius: 2, bgcolor: '#f8fafc', border: '1px solid', borderColor: 'grey.200' }}
                      >
                        <Typography variant="body2" fontWeight={700}>{sec.name}</Typography>
                        <Typography variant="body2" color={sec.questions === 0 ? 'warning.main' : 'text.secondary'} fontWeight={600}>
                          {sec.questions === 0 ? 'No questions yet' : `${sec.questions} questions`}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                  {info.questionCount < info.plannedQuestions && info.questionCount > 0 && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, lineHeight: 1.6 }}>
                      The full paper is {info.plannedQuestions} questions. We are still reviewing questions for some of
                      your subjects, so this mock is shorter and the timer is scaled to match.
                    </Typography>
                  )}
                </Box>
              )}
              <Typography variant="subtitle2" component="h2" fontWeight={800} gutterBottom>
                Before you begin
              </Typography>
              <Box sx={{ display: 'grid', gap: 1.5, mb: 3 }}>
                {RULES.map((r) => (
                  <Box key={r.text} sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                    <Box sx={{ width: 34, height: 34, borderRadius: 2, background: '#eff6ff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      <r.icon sx={{ color: 'primary.main', fontSize: 19 }} />
                    </Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {r.text}
                    </Typography>
                  </Box>
                ))}
              </Box>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2.5, lineHeight: 1.6 }}>
                {cbt.remote
                  ? 'Questions and deadlines are served by the exam engine — answer keys never reach your device.'
                  : 'Demo content is a 15-question sample. Connect Supabase to run server-timed mocks from the live question bank.'}
              </Typography>

              {blocked && !error && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  {blocked}
                </Alert>
              )}
              {info && info.questionCount === 0 && !blocked && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  Questions for your subjects are still being reviewed, so a mock can&apos;t start yet. Try topic practice
                  in the meantime.
                </Alert>
              )}

              {error && (
                <Alert
                  severity={limitHit ? 'warning' : 'error'}
                  sx={{ mb: 2 }}
                  action={limitHit
                    ? <Button color="inherit" size="small" component={Link} to="/upgrade">Upgrade</Button>
                    : undefined}
                >
                  {error}
                </Alert>
              )}
              {saved && !error && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  You have an unfinished mock — your answers were autosaved.
                </Alert>
              )}

              <Box sx={{ display: 'flex', gap: 2 }}>
                {saved && (
                  <Button variant="outlined" size="large" fullWidth onClick={resume} disabled={busy}>
                    {busy ? 'Restoring…' : 'Resume mock'}
                  </Button>
                )}
                <Button
                  variant="contained"
                  size="large"
                  fullWidth
                  onClick={startNew}
                  disabled={busy || Boolean(blocked) || info?.questionCount === 0}
                >
                  {busy ? 'Starting…' : saved ? 'Start new mock' : 'Start mock exam'}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </motion.div>
      </Container>
    )
  }

  // ============ EXAM SCREEN ============
  return (
    <Box sx={{ minHeight: 'calc(100vh - 64px)', bgcolor: '#f1f5f9' }}>
      {/* exam top bar */}
      <Box
        sx={{
          background: '#0f172a',
          color: 'white',
          position: 'sticky',
          top: 64,
          zIndex: 40,
          boxShadow: '0 10px 30px -15px rgba(0,0,0,.6)',
        }}
      >
        <Container maxWidth="md" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1.5, gap: 2 }}>
          <Box>
            <Typography component="h1" className="font-display" fontWeight={700} fontSize={16} sx={{ lineHeight: 1.2 }}>
              {examTitle}
            </Typography>
            <Typography variant="caption" sx={{ color: '#cbd5e1' }}>
              Question {qIdx + 1} of {questions.length} · {answeredCount} answered
            </Typography>
          </Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              px: 2,
              py: 0.8,
              borderRadius: 999,
              bgcolor: lowTime ? 'rgba(220,38,38,.2)' : 'rgba(37,99,235,.25)',
              border: '1px solid',
              borderColor: lowTime ? 'rgba(220,38,38,.6)' : 'rgba(96,165,250,.5)',
              animation: lowTime ? 'pulse-dot 1s ease-in-out infinite' : 'none',
            }}
          >
            <Schedule sx={{ color: lowTime ? '#f87171' : '#60a5fa', fontSize: 20 }} />
            <Typography
              role="timer"
              aria-label={`Time remaining ${formatTime(remaining)}`}
              className="font-display"
              fontWeight={700}
              fontSize={19}
              sx={{ color: lowTime ? '#fca5a5' : 'white', minWidth: 58, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}
            >
              {formatTime(remaining)}
            </Typography>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="md" sx={{ py: 3 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {/* paper tabs (sectioned mocks) */}
        {sections.length > 1 && (
          <Box role="tablist" aria-label="Papers" sx={{ display: 'flex', gap: 1, mb: 2, overflowX: 'auto', pb: 0.5 }}>
            {sections.map((sec) => {
              const active = sec === currentSection
              const done = exam.questionKeys
                .slice(sec.start, sec.end + 1)
                .filter((k) => exam.answers[k] !== null && exam.answers[k] !== undefined).length
              return (
                <Chip
                  key={sec.name}
                  role="tab"
                  aria-selected={active}
                  label={`${sec.name} · ${done}/${sec.end - sec.start + 1}`}
                  onClick={() => setQIdx(sec.start)}
                  color={active ? 'primary' : 'default'}
                  variant={active ? 'filled' : 'outlined'}
                  sx={{ fontWeight: 700, flexShrink: 0, bgcolor: active ? undefined : 'white' }}
                />
              )
            })}
          </Box>
        )}

        {/* question-number grid */}
        <Box component="nav" aria-label="Question navigator" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
          {exam.questionKeys.slice(navRange.start, navRange.end + 1).map((key, offset) => {
            const i = navRange.start + offset
            const answered = exam.answers[key] !== null && exam.answers[key] !== undefined
            const flagged = exam.flagged.includes(key)
            const isCurrent = i === qIdx
            return (
              <ButtonBase
                key={key}
                onClick={() => setQIdx(i)}
                aria-label={`Question ${i + 1}${answered ? ', answered' : ', not answered'}${flagged ? ', flagged' : ''}`}
                aria-current={isCurrent ? 'true' : undefined}
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 2,
                  fontSize: 13.5,
                  fontWeight: 800,
                  border: '2px solid',
                  borderColor: flagged ? '#f59e0b' : isCurrent ? '#2563eb' : answered ? '#059669' : '#cbd5e1',
                  background: isCurrent ? GRADIENTS.primary : answered ? GRADIENTS.success : flagged ? '#fffbeb' : 'white',
                  color: isCurrent || answered ? 'white' : flagged ? '#b45309' : 'text.secondary',
                  boxShadow: isCurrent ? SHADOWS.lift : 'none',
                  transition: 'transform .15s ease',
                  '&:hover': { transform: 'translateY(-2px)' },
                  '&.Mui-focusVisible': { outline: '3px solid #f59e0b', outlineOffset: 2 },
                }}
              >
                {i + 1}
              </ButtonBase>
            )
          })}
          <Box sx={{ display: 'flex', gap: 1.5, ml: 'auto', alignItems: 'center', flexWrap: 'wrap' }}>
            {[
              { c: GRADIENTS.primary, l: 'Current' },
              { c: GRADIENTS.success, l: 'Answered' },
              { c: '#fffbeb', l: 'Flagged', border: '#f59e0b' },
              { c: 'white', l: 'Unseen', border: '#cbd5e1' },
            ].map((k) => (
              <Box key={k.l} sx={{ display: 'flex', gap: 0.6, alignItems: 'center' }}>
                <Box sx={{ width: 13, height: 13, borderRadius: 1, bgcolor: k.c, border: `2px solid ${k.border ?? 'transparent'}` }} />
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  {k.l}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* question */}
        {current && (
          <motion.div key={current.key} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
            <Card sx={{ mb: 2.5 }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <Chip label={`Q${qIdx + 1}`} size="small" color="primary" variant="outlined" />
                  <Typography variant="caption" color="text.secondary" fontWeight={700} noWrap>
                    {currentSection ? currentSection.name : 'Single answer'}
                  </Typography>
                </Box>
                <Typography id="mock-question-stem" sx={{ fontWeight: 600, lineHeight: 1.75, fontSize: 17, overflowWrap: 'anywhere', whiteSpace: 'pre-line' }}>
                  {current.stem}
                </Typography>
              </CardContent>
            </Card>

            <Box role="radiogroup" aria-labelledby="mock-question-stem" sx={{ display: 'grid', gap: 1.5, mb: 3 }}>
              {current.options.map((opt, i) => {
                const isPicked = exam.answers[current.key] === i
                return (
                  <ButtonBase
                    key={i}
                    role="radio"
                    aria-checked={isPicked}
                    onClick={() => answer(i)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      textAlign: 'left',
                      width: '100%',
                      gap: 2,
                      p: 1.8,
                      borderRadius: 3,
                      border: '2px solid',
                      borderColor: isPicked ? 'primary.main' : 'grey.200',
                      bgcolor: isPicked ? '#eff6ff' : 'white',
                      transition: 'border-color .15s ease, box-shadow .15s ease',
                      '&:hover': { borderColor: 'primary.light', boxShadow: SHADOWS.soft },
                      '&.Mui-focusVisible': { outline: '3px solid #f59e0b', outlineOffset: 2 },
                    }}
                  >
                    <Box
                      aria-hidden
                      sx={{
                        width: 38,
                        height: 38,
                        borderRadius: 2,
                        flexShrink: 0,
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 800,
                        color: isPicked ? 'white' : 'text.secondary',
                        background: isPicked ? GRADIENTS.primary : '#f1f5f9',
                      }}
                    >
                      {String.fromCharCode(65 + i)}
                    </Box>
                    <Typography component="span" sx={{ fontWeight: isPicked ? 700 : 500, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
                      <Box component="span" sx={visuallyHidden}>{`Option ${String.fromCharCode(65 + i)}: `}</Box>
                      {opt}
                    </Typography>
                  </ButtonBase>
                )
              })}
            </Box>
          </motion.div>
        )}

        {/* nav + submit */}
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
          <Button disabled={qIdx === 0} onClick={() => setQIdx(qIdx - 1)} variant="outlined" size="large">
            ← Previous
          </Button>
          <Button
            variant={exam.flagged.includes(current?.key ?? '') ? 'contained' : 'outlined'}
            color="secondary"
            startIcon={<Flag />}
            size="large"
            onClick={() => current && toggleFlag(current.key)}
          >
            {exam.flagged.includes(current?.key ?? '') ? 'Flagged' : 'Flag'}
          </Button>
          <Button
            disabled={qIdx >= questions.length - 1}
            onClick={() => setQIdx(qIdx + 1)}
            variant="outlined"
            size="large"
            sx={{ ml: 'auto' }}
          >
            Next →
          </Button>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', md: 'block' }, mt: 1.5 }}>
          Keyboard: A–E to answer · N next · P previous
        </Typography>

        <Card sx={{ mt: 3, bgcolor: '#0f172a', color: 'white', backgroundImage: 'none', border: 'none' }}>
          <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', p: 2.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <HelpOutline sx={{ color: '#64748b' }} />
              <Box>
                <Typography fontWeight={700} fontSize={15}>
                  {answeredCount} of {questions.length} answered
                </Typography>
                <Box sx={{ width: 180, height: 8, bgcolor: '#1e293b', borderRadius: 999, mt: 0.8, overflow: 'hidden' }}>
                  <Box sx={{ height: '100%', width: `${(answeredCount / questions.length) * 100}%`, background: GRADIENTS.primary, borderRadius: 999, transition: 'width .3s' }} />
                </Box>
              </Box>
            </Box>
            <Button variant="contained" color="error" size="large" onClick={() => setConfirmSubmit(true)}>
              Submit exam
            </Button>
          </CardContent>
        </Card>
      </Container>

      <Dialog open={confirmSubmit} onClose={() => setConfirmSubmit(false)}>
        <DialogTitle className="font-display" sx={{ fontWeight: 700 }}>
          Submit mock exam?
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            You answered <strong>{answeredCount}</strong> of <strong>{questions.length}</strong> questions
            {answeredCount < questions.length ? ` — ${questions.length - answeredCount} still blank` : ''}.
            After submission you cannot change answers — your score will be revealed immediately.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ pb: 2.5, px: 3 }}>
          <Button onClick={() => setConfirmSubmit(false)} size="large">
            Keep working
          </Button>
          <Button variant="contained" color="error" size="large" onClick={() => void submit()} disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit now'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
