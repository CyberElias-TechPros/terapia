'use client'

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  LinearProgress,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import ArrowBack from '@mui/icons-material/ArrowBack'
import CheckCircle from '@mui/icons-material/CheckCircle'
import Lightbulb from '@mui/icons-material/Lightbulb'
import Replay from '@mui/icons-material/Replay'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Link, useNavigate } from '../lib/router'
import { QUESTIONS, SUBJECTS, TOPICS, getExam, subjectName, subjectsForExam } from '../lib/store'
import { track } from '../lib/analytics'
import { noteLocalAnswer, saveResult } from '../lib/progress'
import { useAuth } from '../lib/auth'
import { queryParam } from '../lib/nav'
import * as cbt from '../lib/cbt'
import QuestionPictures from '../components/QuestionPictures'
import ScoreRing from '../components/ScoreRing'
import TheorySession from '../components/TheorySession'
import { GRADIENTS, SHADOWS } from '../theme'
import { celebrate, subjectStyle } from '../lib/visuals'

type Stage = 'loading' | 'pick-subject' | 'pick-topic' | 'quiz' | 'theory' | 'summary'
type QueueItem = cbt.PracticeQuestion
interface Reveal {
  isCorrect: boolean
  correctIndex: number
  explanation: string
}

/** Make a non-button element usable from the keyboard (Enter / Space) and by screen readers. */
function pressable(onPress: () => void, disabled = false) {
  return {
    role: 'button' as const,
    tabIndex: disabled ? -1 : 0,
    'aria-disabled': disabled || undefined,
    onClick: () => {
      if (!disabled) onPress()
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (disabled) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onPress()
      }
    },
  }
}

export default function Practice() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  // A link straight into a drill (mistakes, or one topic) shows a loading line, not the subject list.
  const [stage, setStage] = useState<Stage>(() =>
    queryParam('mistakes') === '1' || (queryParam('subject') && queryParam('topic')) ? 'loading' : 'pick-subject',
  )
  const [subjectId, setSubjectId] = useState<string | null>(null)
  // A mistakes drill re-serves the learner's own wrong answers instead of fresh questions.
  const [drill, setDrill] = useState<{ subjectCode?: string; sessionId?: string } | null>(null)
  const [mistakesLeft, setMistakesLeft] = useState<number | null>(null)
  const linked = useRef(false)
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [reveal, setReveal] = useState<Reveal | null>(null)
  const [checking, setChecking] = useState(false)
  const [checkError, setCheckError] = useState('')
  const [starting, setStarting] = useState<string | null>(null)
  const [answeredCount, setAnsweredCount] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [wrongIds, setWrongIds] = useState<string[]>([])
  const [setId, setSetId] = useState<string | null>(null)
  // null = not known yet; -1 = unlimited; otherwise questions left today.
  const [remaining, setRemaining] = useState<number | null>(cbt.remote ? null : -1)
  const [notice, setNotice] = useState<{ text: string; upgrade: boolean } | null>(null)
  const [serverTopics, setServerTopics] = useState<{ code: string; name: string; count: number }[] | null>(null)
  const [topicsFailed, setTopicsFailed] = useState(false)
  // Objective questions are answered and scored; theory questions are self-marked.
  const [kind, setKind] = useState<cbt.QuestionKind>('objective')
  const [totals, setTotals] = useState<{ objective: number | null; theory: number | null }>({ objective: null, theory: null })
  const [theoryTopic, setTheoryTopic] = useState<string | null>(null)
  const counted = useRef<Set<string>>(new Set())

  const availableSubjects = useMemo(() => {
    // No saved subjects (legacy accounts) → offer the whole list for the learner's exam.
    const examSubjects = subjectsForExam(getExam(profile?.examType))
    if (!profile?.subjects?.length) return examSubjects
    const mine = SUBJECTS.filter((s) => profile.subjects.includes(s.id))
    return mine.length ? mine : examSubjects
  }, [profile])
  const exam = getExam(profile?.examType)

  // Today's allowance, so the learner sees it before starting rather than after.
  useEffect(() => {
    if (!cbt.remote) return
    let alive = true
    cbt
      .getMe()
      .then((me) => alive && setRemaining(me.limits.practiceRemainingToday))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  // Deep links:
  //   /practice?subject=eng              that subject's topics
  //   /practice?subject=eng&topic=code   straight into ten questions on that topic
  //   /practice?mistakes=1[&subject=][&session=]   a drill of the learner's wrong answers
  useEffect(() => {
    if (linked.current) return
    linked.current = true
    const wanted = queryParam('subject')?.toLowerCase()
    const match = wanted ? availableSubjects.find((s) => s.id === wanted || s.code.toLowerCase() === wanted) : undefined
    if (queryParam('mistakes') === '1') {
      // The subject may be one the learner no longer takes: pass the code through as given.
      void startMistakes({ subjectCode: match?.code ?? wanted?.toUpperCase(), sessionId: queryParam('session') ?? undefined })
      return
    }
    if (!match) {
      setStage('pick-subject')
      return
    }
    setSubjectId(match.id)
    const topic = queryParam('topic')
    if (topic) void startQuiz(topic, match.id)
    else setStage('pick-topic')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Server topic list (published-question counts) whenever a subject is opened.
  useEffect(() => {
    if (stage !== 'pick-topic' || !subjectId || !cbt.remote) return
    const subject = SUBJECTS.find((s) => s.id === subjectId)
    if (!subject) return
    let alive = true
    setServerTopics(null)
    setTopicsFailed(false)
    cbt.getTopicList(subject.code, kind)
      .then((list) => {
        if (!alive) return
        setTotals({ objective: list.objectiveTotal, theory: list.theoryTotal })
        // A subject that holds only theory questions opens straight on them.
        if (kind === 'objective' && list.objectiveTotal === 0 && (list.theoryTotal ?? 0) > 0) {
          setKind('theory')
          return
        }
        setServerTopics(list.topics)
      })
      .catch(() => {
        if (!alive) return
        setServerTopics([])
        setTopicsFailed(true)
      })
    return () => {
      alive = false
    }
  }, [stage, subjectId, kind])

  function beginSet(res: cbt.PracticeStartResult) {
    setQueue(res.questions)
    setSetId(res.setId)
    setRemaining(res.remainingToday)
    setIdx(0)
    setPicked(null)
    setReveal(null)
    setCheckError('')
    setAnsweredCount(0)
    setCorrectCount(0)
    setWrongIds([])
    setStage('quiz')
  }

  function startFailed(e: unknown, fallback: Stage) {
    const err = e as cbt.CbtError
    if (err?.code === 'practice_limit') {
      setRemaining(0)
      setNotice({
        text: "You have used today's free practice questions. More unlock at midnight — or upgrade for unlimited practice.",
        upgrade: true,
      })
      track('quota_blocked', { kind: 'practice' })
    } else {
      console.error('practice start failed', e)
      setNotice({ text: err?.message || 'Could not start the session — check your connection and try again.', upgrade: false })
    }
    setStage((current) => (current === 'loading' ? fallback : current))
  }

  /** Ten of the learner's own wrong answers: all of them, one subject's, or one mock's. */
  async function startMistakes(scope: { subjectCode?: string; sessionId?: string }) {
    if (starting !== null) return
    setNotice(null)
    setStarting('mistakes')
    setStage('loading')
    try {
      const res = await cbt.practiceStart({ ...scope, mistakes: true, limit: 10 })
      if (!res.questions.length) {
        setDrill(null)
        setNotice({
          text: scope.sessionId
            ? 'Nothing left to retry from that mock — you have put every one of those right.'
            : 'No mistakes to drill right now. Wrong answers from practice and mocks will collect here.',
          upgrade: false,
        })
        setStage('pick-subject')
        return
      }
      setDrill(scope)
      setSubjectId(null)
      setMistakesLeft(res.mistakesLeft ?? null)
      beginSet(res)
      track('practice_start', { subject: scope.subjectCode ?? 'mixed', mistakes: true, questions: res.questions.length })
    } catch (e) {
      setDrill(null)
      startFailed(e, 'pick-subject')
    } finally {
      setStarting(null)
    }
  }

  async function startQuiz(topicCode: string | null, forSubjectId: string | null = subjectId) {
    if (starting !== null) return
    const subject = SUBJECTS.find((s) => s.id === forSubjectId)
    setNotice(null)
    if (kind === 'theory') {
      setTheoryTopic(topicCode)
      setStage('theory')
      return
    }
    setStarting(topicCode ?? 'mixed')
    try {
      const res = await cbt.practiceStart({
        subjectCode: subject?.code,
        topicCode: topicCode ?? undefined,
        limit: 10,
      })
      if (!res.questions.length) {
        setNotice({
          text: topicCode
            ? 'There are no questions in this topic yet — try another topic or the mixed set.'
            : 'There are no questions for this subject yet — try another subject.',
          upgrade: false,
        })
        setStage((current) => (current === 'loading' ? 'pick-topic' : current))
        return
      }
      setDrill(null)
      beginSet(res)
      track('practice_start', { subject: subject?.code ?? 'mixed', by_topic: Boolean(topicCode), questions: res.questions.length })
    } catch (e) {
      startFailed(e, 'pick-topic')
    } finally {
      setStarting(null)
    }
  }

  async function answer() {
    if (picked === null || reveal || checking) return
    const q = queue[idx]
    setChecking(true)
    setCheckError('')
    try {
      const localFallback = QUESTIONS.find((x) => x.id === q.bankCode)
      const result = await cbt.practiceCheck(q.bankCode, picked, setId, localFallback)
      if (!cbt.remote) noteLocalAnswer(q.bankCode, result.isCorrect, 'practice')
      setReveal(result)
      setAnsweredCount((c) => c + 1)
      // The daily allowance counts each question once, so a second try is free.
      if (!counted.current.has(q.bankCode)) {
        counted.current.add(q.bankCode)
        setRemaining((r) => (r !== null && r > 0 ? r - 1 : r))
      }
      if (result.isCorrect) setCorrectCount((c) => c + 1)
      else setWrongIds((w) => [...w, q.bankCode])
    } catch (e) {
      const err = e as cbt.CbtError
      if (err?.code === 'practice_limit') {
        // The allowance ran out part-way through (for example, practice in another tab).
        setRemaining(0)
        setNotice({
          text: "You have used today's free practice questions. More unlock at midnight — or upgrade for unlimited practice.",
          upgrade: true,
        })
        track('quota_blocked', { kind: 'practice' })
        if (answeredCount > 0) finish()
        else setStage('pick-subject')
        return
      }
      console.error('practice check failed', e)
      setCheckError(
        err?.code === 'not_found'
          ? 'This question is no longer available. Skip to the next one.'
          : err?.code === 'in_open_mock'
            ? 'This question is in a mock exam you have not submitted yet, so its answer stays hidden. Skip it, or submit the mock first.'
            : `${err?.message || "We couldn't check that answer."} Your choice is still selected — press Check answer again.`,
      )
    } finally {
      setChecking(false)
    }
  }

  /** Close the set and show the score for the questions actually answered. */
  function finish() {
    if (answeredCount === 0) {
      setStage('pick-subject')
      return
    }
    saveResult({
      id: `p-${Date.now()}`,
      kind: 'practice',
      subjectId,
      score: correctCount,
      total: answeredCount,
      wrongQuestionIds: wrongIds,
      finishedAt: new Date().toISOString(),
    })
    const pct = correctCount / answeredCount
    track('practice_complete', { subject: subject?.code ?? 'mixed', score: correctCount, total: answeredCount })
    if (pct >= 0.7) void celebrate(pct === 1)
    setStage('summary')
  }

  function next() {
    if (idx + 1 >= queue.length) {
      finish()
      return
    }
    setIdx(idx + 1)
    setPicked(null)
    setReveal(null)
    setCheckError('')
  }

  function retryWrong() {
    const wrong = queue.filter((q) => wrongIds.includes(q.bankCode))
    if (!wrong.length) return
    setQueue(wrong)
    setIdx(0)
    setPicked(null)
    setReveal(null)
    setCheckError('')
    setAnsweredCount(0)
    setCorrectCount(0)
    setWrongIds([])
    setStage('quiz')
  }

  function openSubject(id: string) {
    setSubjectId(id)
    setDrill(null)
    setNotice(null)
    setKind('objective')
    setTotals({ objective: null, theory: null })
    setStage('pick-topic')
  }

  const q = queue[idx]
  const subject = SUBJECTS.find((s) => s.id === subjectId)
  const style = subjectStyle(subjectId)

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 4 } }}>
      <AnimatePresence mode="wait">
        {stage === 'loading' && (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Typography role="status" color="text.secondary" sx={{ py: 10, textAlign: 'center' }}>
              Loading your questions…
            </Typography>
          </motion.div>
        )}

        {/* ============ PICK SUBJECT ============ */}
        {stage === 'pick-subject' && (
          <motion.div key="pick-subject" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <Typography variant="h4" component="h1" className="font-display" sx={{ fontWeight: 700 }}>
              Choose a subject
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 1.5 }}>
              Instant feedback with explanations on every question.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
              {remaining !== null && remaining >= 0 && (
                <Chip
                  size="small"
                  variant="outlined"
                  label={remaining === 0 ? "Today's practice questions used up" : `${remaining} practice question${remaining === 1 ? '' : 's'} left today`}
                  color={remaining <= 3 ? 'warning' : 'default'}
                />
              )}
              {remaining === -1 && cbt.remote && (
                <Chip size="small" variant="outlined" label="Unlimited practice" color="success" />
              )}
            </Box>
            {(notice || remaining === 0) && (
              <Alert
                severity="warning"
                sx={{ mb: 2 }}
                action={
                  !notice || notice.upgrade ? (
                    <Button color="inherit" size="small" component={Link} to="/upgrade">
                      Upgrade
                    </Button>
                  ) : undefined
                }
              >
                {notice?.text ??
                  "You have used today's free practice questions. More unlock at midnight — or upgrade for unlimited practice."}
              </Alert>
            )}
            <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3,1fr)' } }}>
              {availableSubjects.map((s, i) => {
                const ss = subjectStyle(s.id)
                const Icon = ss.icon
                const count = QUESTIONS.filter((q2) => q2.subjectId === s.id).length
                return (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    whileHover={{ y: -6 }}
                    style={{ cursor: 'pointer', borderRadius: 16 }}
                    aria-label={`Practise ${subjectName(s, exam)}`}
                    {...pressable(() => openSubject(s.id))}
                  >
                    <Card sx={{ height: '100%', overflow: 'hidden', boxShadow: SHADOWS.soft }}>
                      <Box sx={{ height: 92, background: ss.gradient, display: 'grid', placeItems: 'center', position: 'relative' }}>
                        <Icon sx={{ color: 'white', fontSize: 40 }} />
                        <Chip
                          label={cbt.remote ? 'Open →' : `${count} Qs`}
                          size="small"
                          sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(255,255,255,.92)', color: ss.ink, fontWeight: 800, fontSize: 11.5 }}
                        />
                      </Box>
                      <CardContent sx={{ py: 2, px: 2, textAlign: 'center' }}>
                        <Typography fontWeight={800} fontSize={15}>
                          {subjectName(s, exam)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Practice by topic →
                        </Typography>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </Box>
          </motion.div>
        )}

        {/* ============ PICK TOPIC ============ */}
        {stage === 'pick-topic' && subject && (
          <motion.div key="pick-topic" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <Button startIcon={<ArrowBack />} onClick={() => setStage('pick-subject')} sx={{ mb: 2 }}>
              All subjects
            </Button>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
              <Box sx={{ width: 52, height: 52, borderRadius: 3, background: style.gradient, display: 'grid', placeItems: 'center' }}>
                <style.icon sx={{ color: 'white', fontSize: 26 }} />
              </Box>
              <Box>
                <Typography variant="h5" component="h1" className="font-display" fontWeight={700}>
                  {subjectName(subject, exam)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Pick a topic or go mixed
                </Typography>
              </Box>
            </Box>
            {cbt.remote && (totals.theory ?? 0) > 0 && (
              <Box sx={{ mb: 2.5 }}>
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  color="primary"
                  value={kind}
                  onChange={(_, v: cbt.QuestionKind | null) => {
                    if (v && v !== kind) {
                      setNotice(null)
                      setKind(v)
                    }
                  }}
                  aria-label="Kind of question"
                >
                  <ToggleButton value="objective" disabled={totals.objective === 0} sx={{ fontWeight: 800, px: 2 }}>
                    Objective{totals.objective !== null ? ` · ${totals.objective.toLocaleString()}` : ''}
                  </ToggleButton>
                  <ToggleButton value="theory" sx={{ fontWeight: 800, px: 2 }}>
                    Theory{totals.theory !== null ? ` · ${totals.theory.toLocaleString()}` : ''}
                  </ToggleButton>
                </ToggleButtonGroup>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                  {kind === 'theory'
                    ? 'Theory: answer in your own words, open the marking guide, then mark yourself. Not scored.'
                    : 'Objective: choose an answer and get it marked at once, with an explanation.'}
                </Typography>
              </Box>
            )}
            {notice && (
              <Alert
                severity="warning"
                role="alert"
                sx={{ mb: 2 }}
                action={
                  notice.upgrade ? (
                    <Button color="inherit" size="small" component={Link} to="/upgrade">
                      Upgrade
                    </Button>
                  ) : undefined
                }
              >
                {notice.text}
              </Alert>
            )}
            {(() => {
              const loadingTopics = cbt.remote && serverTopics === null
              const topics = cbt.remote
                ? (serverTopics ?? []).map((t) => ({ tid: t.code, name: t.name, count: t.count }))
                : QUESTIONS.filter((q2) => q2.subjectId === subjectId)
                    .map((q2) => q2.topicId)
                    .filter((v, i, a) => a.indexOf(v) === i)
                    .map((tid) => ({
                      tid,
                      name: TOPICS.find((t) => t.id === tid)?.name ?? tid,
                      count: QUESTIONS.filter((q2) => q2.topicId === tid).length,
                    }))
              const rowSx = {
                cursor: starting ? 'progress' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                p: 2,
                opacity: starting ? 0.6 : 1,
                transition: 'all .18s',
                '&:hover': { transform: 'translateX(6px)', borderColor: 'primary.main' },
                '&:focus-visible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 2 },
              }
              return (
                <Box sx={{ display: 'grid', gap: 1.5 }} aria-busy={starting !== null}>
                  <Card sx={rowSx} {...pressable(() => void startQuiz(null), starting !== null)}>
                    <Box sx={{ width: 44, height: 44, borderRadius: 2, background: GRADIENTS.primary, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      <Lightbulb sx={{ color: 'white' }} />
                    </Box>
                    <Box>
                      <Typography fontWeight={800}>
                        {starting === 'mixed'
                          ? 'Loading questions…'
                          : kind === 'theory'
                            ? 'All topics — mixed theory'
                            : 'All topics — mixed practice'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {kind === 'theory' ? 'Five questions from across the subject.' : 'A bit of everything. Best for a quick session.'}
                      </Typography>
                    </Box>
                  </Card>
                  {loadingTopics && (
                    <Typography variant="body2" color="text.secondary" role="status" sx={{ py: 1 }}>
                      Loading topics…
                    </Typography>
                  )}
                  {!loadingTopics && topics.length === 0 && (
                    <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
                      {topicsFailed
                        ? "We couldn't load the topic list — mixed practice still works."
                        : 'No topics with questions here yet.'}
                    </Typography>
                  )}
                  {topics.map((t) => (
                    <Card key={t.tid} sx={rowSx} {...pressable(() => void startQuiz(t.tid), starting !== null)}>
                      <Box sx={{ width: 44, height: 44, borderRadius: 2, background: style.tint, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                        <Typography className="font-display" fontWeight={800} color={style.ink}>
                          {t.count}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography fontWeight={800}>{starting === t.tid ? 'Loading questions…' : t.name}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {t.count} {kind === 'theory' ? 'theory ' : ''}question{t.count === 1 ? '' : 's'}
                        </Typography>
                      </Box>
                    </Card>
                  ))}
                </Box>
              )
            })()}
          </motion.div>
        )}

        {/* ============ THEORY (self-marked) ============ */}
        {stage === 'theory' && subject && (
          <motion.div key="theory" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <TheorySession
              subjectCode={subject.code}
              subjectLabel={subjectName(subject, exam)}
              topicCode={theoryTopic}
              style={style}
              onExit={() => setStage('pick-topic')}
            />
          </motion.div>
        )}

        {/* ============ QUIZ ============ */}
        {stage === 'quiz' && q && (
          <motion.div key="quiz" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Chip
                label={drill ? 'Mistakes drill' : subject ? subjectName(subject, exam) : 'Mixed'}
                size="small"
                sx={{ background: drill ? GRADIENTS.amber : style.gradient, color: 'white', fontWeight: 800 }}
              />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" color="text.secondary" fontWeight={700}>
                  {idx + 1} / {queue.length}
                </Typography>
                <Button size="small" color="inherit" onClick={finish} sx={{ minWidth: 0 }}>
                  {answeredCount === 0 ? 'Exit' : 'End session'}
                </Button>
              </Box>
            </Box>
            <LinearProgress
              variant="determinate"
              value={((idx + (reveal ? 1 : 0)) / queue.length) * 100}
              sx={{ mb: 3, height: 12 }}
            />

            <AnimatePresence mode="wait">
              <motion.div
                key={q.key}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.28 }}
              >
                <Card sx={{ mb: 2.5, borderLeft: `5px solid ${style.ink}` }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="overline" color="text.secondary">
                      Score: {correctCount}
                    </Typography>
                    <Typography sx={{ fontWeight: 600, lineHeight: 1.7, fontSize: 17 }}>
                      {q.stem}
                    </Typography>
                    <QuestionPictures key={q.key} pictures={q.pictures} />
                  </CardContent>
                </Card>

                <Box role="radiogroup" aria-label="Answer options" sx={{ display: 'grid', gap: 1.5, mb: 2.5 }}>
                  {q.options.map((opt, i) => {
                    const isPicked = picked === i
                    const showCorrect = Boolean(reveal && reveal.correctIndex === i)
                    const showWrong = Boolean(reveal && isPicked && reveal.correctIndex !== i)
                    return (
                      <motion.div
                        key={i}
                        whileHover={!reveal ? { x: 6 } : {}}
                        whileTap={!reveal ? { scale: 0.99 } : {}}
                        className={showWrong ? 'shake' : undefined}
                      >
                        <Box
                          role="radio"
                          aria-checked={isPicked}
                          aria-disabled={Boolean(reveal) || undefined}
                          tabIndex={reveal ? -1 : 0}
                          onClick={() => !reveal && setPicked(i)}
                          onKeyDown={(e: KeyboardEvent<HTMLElement>) => {
                            if (reveal) return
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              setPicked(i)
                            }
                          }}
                          sx={{
                            '&:focus-visible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 2 },
                            display: 'flex',
                            alignItems: 'center',
                            gap: 2,
                            p: 1.8,
                            borderRadius: 3,
                            border: '2px solid',
                            borderColor: showCorrect
                              ? 'success.main'
                              : showWrong
                                ? 'error.main'
                                : isPicked
                                  ? 'primary.main'
                                  : 'grey.200',
                            bgcolor: showCorrect
                              ? 'success.light'
                              : showWrong
                                ? 'error.light'
                                : isPicked
                                  ? '#eff6ff'
                                : 'white',
                            cursor: reveal ? 'default' : 'pointer',
                            transition: 'all .15s ease',
                            '&:hover': !reveal ? { borderColor: 'primary.light', bgcolor: '#f8fafc' } : {},
                          }}
                        >
                          <Box
                            sx={{
                              width: 38,
                              height: 38,
                              borderRadius: 2,
                              flexShrink: 0,
                              display: 'grid',
                              placeItems: 'center',
                              fontWeight: 800,
                              color: showCorrect || showWrong || isPicked ? 'white' : 'text.secondary',
                              background: showCorrect
                                ? GRADIENTS.success
                                : showWrong
                                  ? GRADIENTS.danger
                                  : isPicked
                                    ? GRADIENTS.primary
                                    : '#f1f5f9',
                            }}
                          >
                            {showCorrect ? <CheckCircle /> : String.fromCharCode(65 + i)}
                          </Box>
                          <Typography sx={{ fontWeight: isPicked || showCorrect ? 700 : 500, lineHeight: 1.5 }}>
                            {opt}
                          </Typography>
                        </Box>
                      </motion.div>
                    )
                  })}
                </Box>

                <AnimatePresence>
                  {reveal && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                      <Alert
                        severity={reveal.isCorrect ? 'success' : 'info'}
                        icon={false}
                        sx={{ mb: 2.5, alignItems: 'flex-start' }}
                      >
                        <Box sx={{ display: 'flex', gap: 1.2 }}>
                          <Lightbulb sx={{ mt: 0.2, color: reveal.isCorrect ? 'success.main' : 'primary.main' }} />
                          <Box>
                            <Typography fontWeight={800}>
                              {reveal.isCorrect
                                ? 'Correct!'
                                : reveal.correctIndex >= 0
                                  ? `Not quite — the answer is ${String.fromCharCode(65 + reveal.correctIndex)}`
                                  : 'Not quite'}
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 0.4, lineHeight: 1.65 }}>
                              {reveal.explanation}
                            </Typography>
                          </Box>
                        </Box>
                      </Alert>
                    </motion.div>
                  )}
                </AnimatePresence>

                {checkError && (
                  <Alert
                    severity="error"
                    role="alert"
                    sx={{ mb: 2 }}
                    action={
                      <Button color="inherit" size="small" onClick={next}>
                        Skip
                      </Button>
                    }
                  >
                    {checkError}
                  </Alert>
                )}

                <Box sx={{ display: 'flex', gap: 2 }}>
                  {!reveal ? (
                    <Button variant="contained" size="large" disabled={picked === null || checking} onClick={() => void answer()} fullWidth sx={{ py: 1.4 }}>
                      {checking ? 'Checking…' : 'Check answer'}
                    </Button>
                  ) : (
                    <Button variant="contained" size="large" onClick={next} fullWidth sx={{ py: 1.4 }}>
                      {idx + 1 >= queue.length ? 'See my results' : 'Next question →'}
                    </Button>
                  )}
                </Box>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}

        {/* ============ SUMMARY ============ */}
        {stage === 'summary' && (
          <motion.div key="summary" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <Card sx={{ overflow: 'hidden' }}>
              <Box sx={{ background: GRADIENTS.hero, py: 4, textAlign: 'center', color: 'white' }}>
                <Typography variant="overline" sx={{ color: '#94a3b8' }}>
                  {drill ? 'Mistakes drill complete' : 'Practice complete'}
                </Typography>
                <Typography variant="h5" component="h1" className="font-display" fontWeight={700} sx={{ mt: 0.5 }}>
                  {correctCount === answeredCount
                    ? 'Perfect round! 🎯'
                    : correctCount / Math.max(1, answeredCount) >= 0.7
                      ? 'Solid work! 💪'
                      : 'Good effort — now level up 📈'}
                </Typography>
              </Box>
              <CardContent sx={{ p: 4, textAlign: 'center' }}>
                <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                  <ScoreRing
                    value={correctCount}
                    max={Math.max(1, answeredCount)}
                    size={180}
                    gradientFrom={correctCount / Math.max(1, answeredCount) >= 0.7 ? '#10b981' : '#f59e0b'}
                    gradientTo={correctCount / Math.max(1, answeredCount) >= 0.7 ? '#059669' : '#f97316'}
                    label="Score"
                  />
                </Box>
                <Typography color="text.secondary" sx={{ mb: 3 }}>
                  {drill
                    ? `${correctCount} put right and off your mistakes list${wrongIds.length ? `; ${wrongIds.length} still on it` : ''}.`
                    : wrongIds.length === 0
                      ? 'You got every question right — try a harder topic or a full mock next.'
                      : `${wrongIds.length} to review. Retry them now while the explanations are fresh.`}
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
                  {wrongIds.length > 0 && (
                    <Button variant="contained" color="secondary" startIcon={<Replay />} onClick={retryWrong}>
                      Retry {wrongIds.length} wrong
                    </Button>
                  )}
                  {drill && mistakesLeft !== null && mistakesLeft - correctCount > wrongIds.length && (
                    <Button variant="contained" onClick={() => void startMistakes(drill)}>
                      Drill more mistakes
                    </Button>
                  )}
                  {drill && (
                    <Button variant="outlined" onClick={() => navigate('/mistakes')}>
                      My mistakes
                    </Button>
                  )}
                  {!drill && (
                    <Button variant="outlined" onClick={() => setStage(subjectId ? 'pick-topic' : 'pick-subject')}>
                      New practice
                    </Button>
                  )}
                  {!drill && (
                    <Button variant="outlined" onClick={() => navigate('/mock')}>
                      Take a mock
                    </Button>
                  )}
                  <Button variant="outlined" onClick={() => navigate('/dashboard')}>
                    Dashboard
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </Container>
  )
}
