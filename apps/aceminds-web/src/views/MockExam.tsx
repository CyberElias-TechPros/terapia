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
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material'
import Calculate from '@mui/icons-material/Calculate'
import CheckCircle from '@mui/icons-material/CheckCircle'
import Close from '@mui/icons-material/Close'
import Flag from '@mui/icons-material/Flag'
import GppMaybe from '@mui/icons-material/GppMaybe'
import HelpOutline from '@mui/icons-material/HelpOutline'
import Schedule from '@mui/icons-material/Schedule'
import Undo from '@mui/icons-material/Undo'
import { motion } from 'framer-motion'
import { visuallyHidden } from '@mui/utils'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from '../lib/router'
import { MOCK_TEMPLATE, QUESTIONS } from '../lib/store'
import { track } from '../lib/analytics'
import {
  clearExamState,
  loadExamState,
  noteLocalAnswer,
  saveExamState,
  saveResult,
  type ExamState,
} from '../lib/progress'
import * as cbt from '../lib/cbt'
import Calculator from '../components/Calculator'
import QuestionPictures from '../components/QuestionPictures'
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
  { icon: Calculate, text: 'On-screen calculator, and cross out options you have ruled out' },
  { icon: GppMaybe, text: 'Scores reveal only after you submit — like the real hall' },
]

/** Build the on-device exam state from a server session, keeping what only this device knows. */
function stateFromSession(s: cbt.StartedSession, prev: ExamState | null, title?: string): ExamState {
  const same = prev && prev.sessionId === s.sessionId ? prev : null
  const unsynced = same?.unsynced ?? {}
  return {
    sessionId: s.sessionId,
    isRemote: cbt.remote,
    templateId: MOCK_TEMPLATE.id,
    title: s.title ?? same?.title ?? title,
    subjects: Object.fromEntries(s.questions.filter((q) => q.subjectName).map((q) => [q.key, q.subjectName as string])),
    questionKeys: s.questions.map((q) => q.key),
    bankCodes: Object.fromEntries(s.questions.map((q) => [q.key, q.bankCode])),
    stems: Object.fromEntries(s.questions.map((q) => [q.key, q.stem])),
    options: Object.fromEntries(s.questions.map((q) => [q.key, q.options])),
    pictures: Object.fromEntries(s.questions.filter((q) => q.pictures?.length).map((q) => [q.key, q.pictures ?? []])),
    // An answer still waiting to be saved is newer than the server's copy.
    answers: Object.fromEntries(s.questions.map((q) => [q.key, unsynced[q.key] ?? s.answers[q.key] ?? same?.answers[q.key] ?? null])),
    flagged: same?.flagged ?? [],
    eliminated: same?.eliminated ?? {},
    unsynced,
    startedAt: same?.startedAt ?? new Date().toISOString(),
    expiresAt: s.expiresAt,
    submittedAt: null,
  }
}

export default function MockExam() {
  const navigate = useNavigate()
  const [exam, setExamState] = useState<ExamState | null>(() => loadExamState())
  /** Latest exam state for callbacks that outlive a render (autosave retries, timers). */
  const examRef = useRef<ExamState | null>(exam)
  const [started, setStarted] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [now, setNow] = useState(Date.now())
  const [qIdx, setQIdx] = useState(0)
  const [error, setError] = useState('')
  const [limitHit, setLimitHit] = useState(false)
  const [busy, setBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [retryTick, setRetryTick] = useState(0)
  // undefined = loading, null = unknown (older server / offline) → neutral card.
  const [info, setInfo] = useState<cbt.MockInfo | null | undefined>(undefined)
  const [blocked, setBlocked] = useState<{ code: string; text: string } | null>(null)
  // Exams sat one subject at a time (WAEC, NECO, university tests): the paper chosen here.
  const [paper, setPaper] = useState<string | undefined>(undefined)
  const flushing = useRef<Promise<'ok' | 'offline' | 'closed'> | null>(null)
  /** A mock that ran out of time while the learner was away; the server has just marked it. */
  const [justClosed, setJustClosed] = useState<string | null>(null)
  const [calcOpen, setCalcOpen] = useState(false)

  /** One place that changes the exam: memory, the ref and the device copy stay in step. */
  function commit(next: ExamState | null) {
    examRef.current = next
    setExamState(next)
    if (next && !next.submittedAt) saveExamState(next)
    else clearExamState()
  }

  useEffect(() => {
    if (started) return
    let alive = true
    cbt
      .mockInfo(paper)
      .then((i) => {
        if (!alive) return
        setInfo(i)
        setBlocked(null)
      })
      .catch((e) => {
        if (!alive) return
        setInfo(null)
        const err = e as cbt.CbtError
        setBlocked({ code: err?.code ?? 'error', text: err?.message || 'A mock cannot start right now.' })
      })
    return () => {
      alive = false
    }
  }, [started, paper])

  // A mock begun on another device (or before this browser's storage was cleared) lives on
  // the server. Find it, so the learner is offered "Resume" rather than a start that would
  // quietly reopen it.
  useEffect(() => {
    if (!cbt.remote || examRef.current) return
    let alive = true
    cbt
      .restoreMock()
      .then(({ session, closedSessionId }) => {
        if (!alive || examRef.current) return
        if (session) commit(stateFromSession(session, null))
        else if (closedSessionId) setJustClosed(closedSessionId)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sections = useMemo(() => (exam ? buildSections(exam.questionKeys, exam.subjects) : []), [exam])

  const questions = useMemo(
    () =>
      exam
        ? exam.questionKeys.map((key) => ({
            key,
            bankCode: exam.bankCodes[key],
            stem: exam.stems[key],
            options: exam.options[key],
            pictures: exam.pictures?.[key],
          }))
        : [],
    [exam],
  )
  const current = questions[qIdx]

  // Server-generated deadline (remote) or local clock (demo).
  const remaining = exam
    ? Math.max(0, Math.floor((new Date(exam.expiresAt).getTime() - now) / 1000))
    : 0
  const unsyncedCount = exam?.unsynced ? Object.keys(exam.unsynced).length : 0

  useEffect(() => {
    if (!started || !exam) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [started, exam])

  // Keyboard shortcuts, as in the real CBT hall: A–E answer, N next, P previous.
  // Shift with A–E crosses an option out (or brings it back).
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
        if (!current || choice >= current.options.length) return
        if (e.shiftKey) toggleEliminated(current.key, choice)
        else answer(choice)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, exam, current, confirmSubmit])

  // Auto-submit on expiry (CBT engine rule). `retryTick` re-runs it if the first try failed.
  useEffect(() => {
    if (exam && started && remaining === 0 && !exam.submittedAt) void submit(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, started, exam?.sessionId, retryTick])

  // Answers that have not reached the server are retried in the background, and at once
  // when the connection comes back.
  useEffect(() => {
    if (!started || unsyncedCount === 0) return
    const t = setInterval(() => void flush(), 8000)
    const onOnline = () => void flush()
    window.addEventListener('online', onOnline)
    return () => {
      clearInterval(t)
      window.removeEventListener('online', onOnline)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, unsyncedCount > 0])

  // Closing the tab with answers still waiting to be sent: they are kept on this device, but
  // only reach the paper if this browser comes back before time runs out. Say so.
  useEffect(() => {
    if (!started || unsyncedCount === 0) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [started, unsyncedCount])

  /**
   * Send every answer the server has not confirmed. Only one run at a time; an answer that
   * was changed while it was being sent stays queued with its new value.
   */
  function flush(): Promise<'ok' | 'offline' | 'closed'> {
    if (flushing.current) return flushing.current
    const run = (async (): Promise<'ok' | 'offline' | 'closed'> => {
      setSyncing(true)
      try {
        for (;;) {
          const state = examRef.current
          if (!state || !state.isRemote) return 'ok'
          const entry = Object.entries(state.unsynced ?? {})[0]
          if (!entry) return 'ok'
          const [key, choice] = entry
          try {
            const r = await cbt.answerRemote(state.sessionId, key, choice)
            if (r.expired) return 'closed'
          } catch (e) {
            const code = (e as cbt.CbtError)?.code
            if (code === 'closed') return 'closed'
            // The question or choice is not valid for this session: retrying cannot help.
            if (code !== 'not_found' && code !== 'bad_choice' && code !== 'bad_request') return 'offline'
          }
          const latest = examRef.current
          if (latest && latest.sessionId === state.sessionId && latest.unsynced?.[key] === choice) {
            const rest = { ...latest.unsynced }
            delete rest[key]
            commit({ ...latest, unsynced: rest })
          }
        }
      } finally {
        setSyncing(false)
        flushing.current = null
      }
    })()
    flushing.current = run
    return run
  }

  function begin(state: ExamState) {
    commit(state)
    const firstBlank = state.questionKeys.findIndex((k) => state.answers[k] === null || state.answers[k] === undefined)
    setQIdx(firstBlank > 0 ? firstBlank : 0)
    setNow(Date.now())
    setStarted(true)
    if (Object.keys(state.unsynced ?? {}).length) void flush()
  }

  async function startNew() {
    setError('')
    setLimitHit(false)
    setBusy(true)
    try {
      // One-subject papers start with the subject on screen (the first one unless changed).
      const s = await cbt.mockStart(info?.mode === 'single_subject' ? (paper ?? info.selectedSubject ?? undefined) : undefined)
      if (!s.questions.length) throw new cbt.CbtError('no_questions', 'There are no questions for this mock yet — please check back soon.')
      // The server reopens a mock that is still running instead of starting a second one.
      begin(stateFromSession(s, examRef.current, info?.title))
      track('mock_start', { questions: s.questions.length })
    } catch (e) {
      const err = e as cbt.CbtError
      setError(err?.message || 'Could not start the mock. Please try again.')
      if (err?.code === 'mock_limit') {
        setLimitHit(true)
        track('quota_blocked', { kind: 'mock' })
      }
    } finally {
      setBusy(false)
    }
  }

  /** The saved mock has ended on the server: record its result and show it. */
  async function showClosedResult(state: ExamState) {
    const outcome = await cbt.submitRemote(state.sessionId)
    saveResult(cbt.recordFromMock(state.sessionId, outcome, new Date().toISOString()))
    commit(null)
    setStarted(false)
    navigate(`/results/${state.sessionId}`)
  }

  async function resume() {
    const state = examRef.current
    if (!state) return
    setError('')
    setBusy(true)
    try {
      if (state.isRemote) {
        // Server is the source of truth for resume (questions, answers, deadline).
        const s = await cbt.mockRestore()
        if (s) {
          begin(stateFromSession(s, state))
        } else {
          // Time ran out while the learner was away — the server has marked it.
          await showClosedResult(state)
        }
      } else {
        begin(state)
      }
    } catch (e) {
      const err = e as cbt.CbtError
      if (err?.code === 'not_found') {
        commit(null)
        setError('Your previous mock is no longer available. You can start a new one.')
      } else {
        setError(err?.message || 'Could not resume the mock. Please try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  /** End the saved mock without reopening it (pre-start screen). */
  async function endSaved() {
    const state = examRef.current
    if (!state) return
    setConfirmEnd(false)
    setError('')
    setBusy(true)
    try {
      if (state.isRemote) {
        await flush()
        await showClosedResult(state)
      } else {
        commit(null)
      }
    } catch (e) {
      setError((e as Error)?.message || 'Could not end the mock. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function answer(choice: number) {
    const state = examRef.current
    if (!state || !current || state.submittedAt) return
    // Choosing an option that was crossed out brings it back.
    const struck = state.eliminated?.[current.key] ?? []
    const next: ExamState = {
      ...state,
      answers: { ...state.answers, [current.key]: choice },
      ...(struck.includes(choice) ? { eliminated: { ...state.eliminated, [current.key]: struck.filter((i) => i !== choice) } } : {}),
      // Queued until the server confirms it; survives refresh, sign-in elsewhere and bad signal.
      ...(state.isRemote ? { unsynced: { ...state.unsynced, [current.key]: choice } } : {}),
    }
    commit(next)
    if (next.isRemote) {
      void flush().then((r) => {
        if (r === 'closed') void submit(true)
      })
    }
  }

  function toggleFlag(key: string) {
    const state = examRef.current
    if (!state) return
    const flagged = state.flagged.includes(key)
      ? state.flagged.filter((f) => f !== key)
      : [...state.flagged, key]
    commit({ ...state, flagged })
  }

  /** Cross an option out, or bring it back. The learner's own working: it changes no answer. */
  function toggleEliminated(key: string, choice: number) {
    const state = examRef.current
    if (!state || state.submittedAt) return
    // The chosen answer cannot be crossed out; pick another option first.
    if (state.answers[key] === choice) return
    const struck = state.eliminated?.[key] ?? []
    const next = struck.includes(choice) ? struck.filter((i) => i !== choice) : [...struck, choice]
    commit({ ...state, eliminated: { ...state.eliminated, [key]: next } })
  }

  async function submit(auto = false) {
    const exam = examRef.current
    if (!exam || exam.submittedAt || submitting) return
    setSubmitting(true)
    setError('')
    const closedAt = new Date().toISOString()

    let score = 0
    let wrong: string[] = []
    let breakdown: { subjectCode: string; correct: number; total: number }[] | undefined
    let picks: Record<string, number | null> | undefined

    try {
      if (exam.isRemote) {
        // Every answer must be on the server before it marks the paper.
        const synced = await flush()
        const waiting = Object.keys(examRef.current?.unsynced ?? {}).length
        if (synced === 'offline' && waiting > 0 && !auto) {
          throw new cbt.CbtError(
            'network',
            `${waiting} of your answers ${waiting === 1 ? 'has' : 'have'} not reached us yet because the connection dropped`,
          )
        }
        // Server-side scoring — idempotent, deadline-aware.
        const outcome = await cbt.submitRemote(exam.sessionId)
        score = outcome.score
        wrong = outcome.wrongBankCodes
        breakdown = outcome.breakdown
      } else {
        // Local scoring for demo mode (bank answers stay on device).
        picks = {}
        for (const key of exam.questionKeys) {
          const bankCode = exam.bankCodes[key]
          const q = QUESTIONS.find((x) => x.id === bankCode)
          if (q && exam.answers[key] === q.correctIndex) score += 1
          else {
            wrong.push(bankCode)
            picks[bankCode] = exam.answers[key] ?? null
            // A wrong answer (not a blank) goes on the demo mistakes list.
            if (q && typeof exam.answers[key] === 'number') noteLocalAnswer(bankCode, false, 'mock')
          }
        }
      }
    } catch (e) {
      setConfirmSubmit(false)
      setSubmitting(false)
      const detail = e instanceof Error && e.message ? e.message.replace(/[.\s]+$/, '') : ''
      setError(
        auto
          ? "Time is up. We couldn't reach the server to mark your exam — your answers are saved on this device and we will keep trying."
          : `We couldn't submit your exam${detail ? ` — ${detail}` : ''}. Your answers are saved on this device. Check your connection and press Submit again.`,
      )
      // Out of time and offline: keep trying until the paper is marked.
      if (auto) setTimeout(() => setRetryTick((t) => t + 1), 6000)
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
      picks,
    })
    commit(null)
    setConfirmSubmit(false)
    setSubmitting(false)
    setStarted(false)
    setCalcOpen(false)
    track('mock_complete', { score, total: exam.questionKeys.length, auto })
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
    const saved = exam && !exam.submittedAt ? exam : null
    const savedExpired = Boolean(saved) && remaining === 0
    const noMocksLeft = !saved && info?.mocksRemainingToday === 0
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
              {info?.mode === 'single_subject' && (info.choices?.length ?? 0) > 1 && !saved && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle2" component="h2" fontWeight={800} gutterBottom>
                    Choose a paper
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                    This exam is sat one subject at a time. Pick the paper for this sitting.
                  </Typography>
                  <Box role="radiogroup" aria-label="Paper" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {(info.choices ?? []).map((c) => {
                      const selected = (paper ?? info.selectedSubject) === c.code
                      return (
                        <Chip
                          key={c.code}
                          role="radio"
                          aria-checked={selected}
                          clickable={c.questions > 0}
                          disabled={c.questions === 0 || busy}
                          onClick={() => setPaper(c.code)}
                          label={c.questions === 0 ? `${c.name} · no questions yet` : `${c.name} · ${c.questions}`}
                          color={selected ? 'primary' : 'default'}
                          variant={selected ? 'filled' : 'outlined'}
                          sx={{ fontWeight: 700 }}
                        />
                      )
                    })}
                  </Box>
                </Box>
              )}
              {info && info.sections.length > 0 && info.mode !== 'single_subject' && (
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
                      The full paper is {info.plannedQuestions} questions. Some of your subjects have fewer objective
                      questions than that so far, so this mock is shorter and the timer is scaled to match.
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
                  : 'Demo mode: a 15-question sample marked on this device.'}
              </Typography>

              {blocked && !error && !saved && (
                <Alert
                  severity="info"
                  sx={{ mb: 2 }}
                  action={
                    blocked.code === 'no_subjects' ? (
                      <Button color="inherit" size="small" component={Link} to="/onboarding">
                        Choose subjects
                      </Button>
                    ) : blocked.code === 'no_template' ? (
                      <Button color="inherit" size="small" component={Link} to="/practice">
                        Practise
                      </Button>
                    ) : undefined
                  }
                >
                  {blocked.text}
                </Alert>
              )}
              {info && info.questionCount === 0 && !blocked && !saved && (
                <Alert
                  severity="info"
                  sx={{ mb: 2 }}
                  action={
                    <Button color="inherit" size="small" component={Link} to="/practice">
                      Practise
                    </Button>
                  }
                >
                  {info.mode === 'single_subject'
                    ? 'There are no objective questions for this paper yet. Choose another paper, or try topic practice.'
                    : "There are no questions for your subjects yet, so a mock can't start. Try topic practice in the meantime."}
                </Alert>
              )}
              {justClosed && !saved && (
                <Alert
                  severity="info"
                  sx={{ mb: 2 }}
                  action={
                    <Button color="inherit" size="small" component={Link} to={`/results/${justClosed}`}>
                      See score
                    </Button>
                  }
                >
                  Time ran out on your last mock while you were away. It has been marked with the answers you gave.
                </Alert>
              )}
              {noMocksLeft && !error && (
                <Alert
                  severity="warning"
                  sx={{ mb: 2 }}
                  action={<Button color="inherit" size="small" component={Link} to="/upgrade">Upgrade</Button>}
                >
                  You have used today&apos;s mock on your plan. A new one unlocks at midnight — or upgrade for more
                  mocks each day. Topic practice is still open.
                </Alert>
              )}

              {error && (
                <Alert
                  severity={limitHit ? 'warning' : 'error'}
                  role="alert"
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
                  {savedExpired
                    ? 'Time ran out on your last mock. Open it to see your score.'
                    : `You have an unfinished mock with ${formatTime(remaining)} left on the clock — the timer kept running. Your answers were saved.`}
                </Alert>
              )}

              {saved ? (
                <Box sx={{ display: 'grid', gap: 1.5 }}>
                  <Button variant="contained" size="large" fullWidth onClick={() => void resume()} disabled={busy}>
                    {busy ? 'Opening…' : savedExpired ? 'See my score' : 'Resume mock'}
                  </Button>
                  {!savedExpired && (
                    <Button variant="text" color="inherit" fullWidth onClick={() => setConfirmEnd(true)} disabled={busy}>
                      {saved.isRemote ? 'End it now and see my score' : 'Discard it and start again'}
                    </Button>
                  )}
                </Box>
              ) : (
                <Button
                  variant="contained"
                  size="large"
                  fullWidth
                  onClick={() => void startNew()}
                  disabled={busy || Boolean(blocked) || info?.questionCount === 0 || noMocksLeft}
                >
                  {busy ? 'Starting…' : 'Start mock exam'}
                </Button>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <Dialog open={confirmEnd} onClose={() => setConfirmEnd(false)}>
          <DialogTitle className="font-display" sx={{ fontWeight: 700 }}>
            {saved?.isRemote ? 'End this mock?' : 'Discard this mock?'}
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              {saved?.isRemote
                ? 'It will be marked with the answers you have given so far, and it counts as one of today\'s mocks. You cannot reopen it afterwards.'
                : 'Your answers in this demo mock will be cleared.'}
            </DialogContentText>
          </DialogContent>
          <DialogActions sx={{ pb: 2.5, px: 3 }}>
            <Button onClick={() => setConfirmEnd(false)} size="large">
              Keep it
            </Button>
            <Button variant="contained" color="error" size="large" onClick={() => void endSaved()}>
              {saved?.isRemote ? 'End and mark it' : 'Discard'}
            </Button>
          </DialogActions>
        </Dialog>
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
            {exam.isRemote && (
              <Typography
                variant="caption"
                role="status"
                sx={{ display: 'block', color: unsyncedCount > 0 && !syncing ? '#fcd34d' : '#94a3b8', fontWeight: 600 }}
              >
                {unsyncedCount === 0
                  ? 'All answers saved'
                  : syncing
                    ? 'Saving…'
                    : `${unsyncedCount} answer${unsyncedCount === 1 ? '' : 's'} waiting for connection — kept on this device`}
              </Typography>
            )}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
          <Tooltip title={calcOpen ? 'Hide calculator' : 'Calculator'}>
            <IconButton
              aria-label="Calculator"
              aria-pressed={calcOpen}
              onClick={() => {
                if (!calcOpen) track('calculator_open')
                setCalcOpen((v) => !v)
              }}
              sx={{
                color: 'white',
                border: '1px solid',
                borderColor: calcOpen ? '#60a5fa' : 'rgba(148,163,184,.5)',
                bgcolor: calcOpen ? 'rgba(37,99,235,.45)' : 'transparent',
                borderRadius: 2,
                '&:hover': { bgcolor: 'rgba(37,99,235,.35)' },
                '&.Mui-focusVisible': { outline: '3px solid #f59e0b', outlineOffset: 2 },
              }}
            >
              <Calculate />
            </IconButton>
          </Tooltip>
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
          </Box>
        </Container>
      </Box>

      <Container maxWidth="md" sx={{ py: 3 }}>
        {error && (
          <Alert severity="error" role="alert" sx={{ mb: 2 }}>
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
                <QuestionPictures key={current.key} pictures={current.pictures} />
              </CardContent>
            </Card>

            <Box role="radiogroup" aria-labelledby="mock-question-stem" sx={{ display: 'grid', gap: 1.5, mb: 3 }}>
              {current.options.map((opt, i) => {
                const isPicked = exam.answers[current.key] === i
                const letter = String.fromCharCode(65 + i)
                const struck = !isPicked && (exam.eliminated?.[current.key] ?? []).includes(i)
                return (
                  <Box key={i} sx={{ display: 'flex', alignItems: 'stretch', gap: 1 }}>
                    <ButtonBase
                      role="radio"
                      aria-checked={isPicked}
                      onClick={() => answer(i)}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        textAlign: 'left',
                        flex: 1,
                        minWidth: 0,
                        gap: 2,
                        p: 1.8,
                        borderRadius: 3,
                        border: '2px solid',
                        borderColor: isPicked ? 'primary.main' : 'grey.200',
                        bgcolor: isPicked ? '#eff6ff' : struck ? '#f8fafc' : 'white',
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
                          color: isPicked ? 'white' : struck ? 'text.disabled' : 'text.secondary',
                          background: isPicked ? GRADIENTS.primary : '#f1f5f9',
                        }}
                      >
                        {letter}
                      </Box>
                      <Typography
                        component="span"
                        sx={{
                          fontWeight: isPicked ? 700 : 500,
                          lineHeight: 1.5,
                          overflowWrap: 'anywhere',
                          minWidth: 0,
                          color: struck ? 'text.disabled' : 'text.primary',
                          textDecoration: struck ? 'line-through' : 'none',
                        }}
                      >
                        <Box component="span" sx={visuallyHidden}>{`Option ${letter}${struck ? ', crossed out' : ''}: `}</Box>
                        {opt}
                      </Typography>
                    </ButtonBase>
                    <Tooltip title={isPicked ? '' : struck ? `Bring ${letter} back` : `Cross out ${letter}`}>
                      <Box component="span" sx={{ display: 'flex' }}>
                        <IconButton
                          aria-label={struck ? `Bring option ${letter} back` : `Cross out option ${letter}`}
                          aria-pressed={struck}
                          disabled={isPicked}
                          onClick={() => toggleEliminated(current.key, i)}
                          sx={{
                            width: 44,
                            borderRadius: 3,
                            border: '2px solid',
                            borderColor: 'grey.200',
                            bgcolor: struck ? '#e2e8f0' : 'white',
                            color: 'text.secondary',
                            '&:hover': { borderColor: 'grey.400', bgcolor: '#f1f5f9' },
                            '&.Mui-focusVisible': { outline: '3px solid #f59e0b', outlineOffset: 2 },
                            '&.Mui-disabled': { borderColor: 'grey.100' },
                          }}
                        >
                          {struck ? <Undo fontSize="small" /> : <Close fontSize="small" />}
                        </IconButton>
                      </Box>
                    </Tooltip>
                  </Box>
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
          Keyboard: A–E to answer · Shift + A–E to cross out · N next · P previous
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
            <Button variant="contained" color="error" size="large" onClick={() => setConfirmSubmit(true)} disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit exam'}
            </Button>
          </CardContent>
        </Card>
      </Container>

      <Calculator open={calcOpen} onClose={() => setCalcOpen(false)} />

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
          <Button variant="contained" color="error" size="large" onClick={() => void submit(false)} disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit now'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
