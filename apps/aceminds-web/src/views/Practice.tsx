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
  Typography,
} from '@mui/material'
import ArrowBack from '@mui/icons-material/ArrowBack'
import CheckCircle from '@mui/icons-material/CheckCircle'
import Lightbulb from '@mui/icons-material/Lightbulb'
import Replay from '@mui/icons-material/Replay'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from '../lib/router'
import { QUESTIONS, SUBJECTS, TOPICS, getExam, subjectName, subjectsForExam } from '../lib/store'
import { track } from '../lib/analytics'
import { saveResult } from '../lib/progress'
import { useAuth } from '../lib/auth'
import * as cbt from '../lib/cbt'
import ScoreRing from '../components/ScoreRing'
import { GRADIENTS, SHADOWS } from '../theme'
import { celebrate, subjectStyle } from '../lib/visuals'

type Stage = 'pick-subject' | 'pick-topic' | 'quiz' | 'summary'
type QueueItem = cbt.PracticeQuestion
interface Reveal {
  isCorrect: boolean
  correctIndex: number
  explanation: string
}

export default function Practice() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [stage, setStage] = useState<Stage>('pick-subject')
  const [subjectId, setSubjectId] = useState<string | null>(null)
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [reveal, setReveal] = useState<Reveal | null>(null)
  const [checking, setChecking] = useState(false)
  const [correctCount, setCorrectCount] = useState(0)
  const [wrongIds, setWrongIds] = useState<string[]>([])
  const [setId, setSetId] = useState<string | null>(null)
  const [remaining, setRemaining] = useState<number>(-1)
  const [limitMsg, setLimitMsg] = useState<string | null>(null)
  const [serverTopics, setServerTopics] = useState<{ code: string; name: string; count: number }[] | null>(null)

  const availableSubjects = useMemo(() => {
    // No saved subjects (legacy accounts) → offer the whole list for the learner's exam.
    const examSubjects = subjectsForExam(getExam(profile?.examType))
    if (!profile?.subjects?.length) return examSubjects
    const mine = SUBJECTS.filter((s) => profile.subjects.includes(s.id))
    return mine.length ? mine : examSubjects
  }, [profile])
  const exam = getExam(profile?.examType)

  // Server topic list (published-question counts) whenever a subject is opened.
  useEffect(() => {
    if (stage !== 'pick-topic' || !subjectId || !cbt.remote) return
    const subject = SUBJECTS.find((s) => s.id === subjectId)
    if (!subject) return
    cbt.getTopics(subject.code)
      .then(setServerTopics)
      .catch(() => setServerTopics([]))
  }, [stage, subjectId])

  async function startQuiz(topicCode: string | null) {
    const subject = SUBJECTS.find((s) => s.id === subjectId)
    setLimitMsg(null)
    try {
      const res = await cbt.practiceStart({
        subjectCode: subject?.code,
        topicCode: topicCode ?? undefined,
        limit: 10,
      })
      if (!res.questions.length) {
        setLimitMsg('No published questions here yet — try another subject or the mixed set.')
        return
      }
      setQueue(res.questions)
      setSetId(res.setId)
      setRemaining(res.remainingToday)
      setIdx(0)
      setPicked(null)
      setReveal(null)
      setCorrectCount(0)
      setWrongIds([])
      setStage('quiz')
      track('practice_start', { subject: subject?.code ?? 'mixed', by_topic: Boolean(topicCode), questions: res.questions.length })
    } catch (e) {
      const err = e as cbt.CbtError
      if (err?.code === 'practice_limit') {
        setLimitMsg(err.message)
        track('quota_blocked', { kind: 'practice' })
      } else {
        console.error('practice start failed', e)
        setLimitMsg('Could not start the session — check your connection and try again.')
      }
    }
  }

  async function answer() {
    if (picked === null || reveal || checking) return
    const q = queue[idx]
    setChecking(true)
    try {
      const localFallback = QUESTIONS.find((x) => x.id === q.bankCode)
      const result = await cbt.practiceCheck(q.bankCode, picked, setId, localFallback)
      setReveal(result)
      if (result.isCorrect) setCorrectCount((c) => c + 1)
      else setWrongIds((w) => [...w, q.bankCode])
    } catch (e) {
      console.error('practice check failed', e)
    } finally {
      setChecking(false)
    }
  }

  function next() {
    if (idx + 1 >= queue.length) {
      saveResult({
        id: `p-${Date.now()}`,
        kind: 'practice',
        subjectId,
        score: correctCount,
        total: queue.length,
        wrongQuestionIds: wrongIds,
        finishedAt: new Date().toISOString(),
      })
      const pct = correctCount / queue.length
      track('practice_complete', { subject: subject?.code ?? 'mixed', score: correctCount, total: queue.length })
      if (pct >= 0.7) void celebrate(pct === 1)
      setStage('summary')
      return
    }
    setIdx(idx + 1)
    setPicked(null)
    setReveal(null)
  }

  function retryWrong() {
    const wrong = queue.filter((q) => wrongIds.includes(q.bankCode))
    if (!wrong.length) return
    setQueue(wrong)
    setIdx(0)
    setPicked(null)
    setReveal(null)
    setCorrectCount(0)
    setWrongIds([])
    setStage('quiz')
  }

  const q = queue[idx]
  const subject = SUBJECTS.find((s) => s.id === subjectId)
  const style = subjectStyle(subjectId)

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 4 } }}>
      <AnimatePresence mode="wait">
        {/* ============ PICK SUBJECT ============ */}
        {stage === 'pick-subject' && (
          <motion.div key="pick-subject" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <Typography variant="h4" className="font-display" sx={{ fontWeight: 700 }}>
              Choose a subject
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 1.5 }}>
              Instant feedback with explanations on every question.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
              {remaining >= 0 && (
                <Chip
                  size="small"
                  variant="outlined"
                  label={`${remaining} of today's practice questions left`}
                  color={remaining <= 3 ? 'warning' : 'default'}
                />
              )}
              {remaining === -1 && cbt.remote && (
                <Chip size="small" variant="outlined" label="Unlimited practice" color="success" />
              )}
            </Box>
            {limitMsg && (
              <Alert
                severity="warning"
                sx={{ mb: 2 }}
                action={
                  <Button color="inherit" size="small" component={Link} to="/upgrade">
                    Upgrade
                  </Button>
                }
              >
                {limitMsg}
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
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      setSubjectId(s.id)
                      setServerTopics(null)
                      setStage('pick-topic')
                    }}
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
                <Typography variant="h5" className="font-display" fontWeight={700}>
                  {subjectName(subject, exam)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Pick a topic or go mixed
                </Typography>
              </Box>
            </Box>
            <Box sx={{ display: 'grid', gap: 1.5 }}>
              <Card
                sx={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 2, p: 2, transition: 'all .18s', '&:hover': { transform: 'translateX(6px)', borderColor: 'primary.main' } }}
                onClick={() => void startQuiz(null)}
              >
                <Box sx={{ width: 44, height: 44, borderRadius: 2, background: GRADIENTS.primary, display: 'grid', placeItems: 'center' }}>
                  <Lightbulb sx={{ color: 'white' }} />
                </Box>
                <Box>
                  <Typography fontWeight={800}>All topics — mixed practice</Typography>
                  <Typography variant="caption" color="text.secondary">
                    A bit of everything. Best for a quick session.
                  </Typography>
                </Box>
              </Card>
              {(serverTopics && cbt.remote
                ? serverTopics.map((t) => ({ tid: t.code, name: t.name, count: t.count }))
                : (() => {
                    const tids = QUESTIONS.filter((q2) => q2.subjectId === subjectId)
                      .map((q2) => q2.topicId)
                      .filter((v, i, a) => a.indexOf(v) === i)
                    return tids.map((tid) => ({
                      tid,
                      name: TOPICS.find((t) => t.id === tid)?.name ?? tid,
                      count: QUESTIONS.filter((q2) => q2.topicId === tid).length,
                    }))
                  })()
              ).map((t) => (
                <Card
                  key={t.tid}
                  sx={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 2, p: 2, transition: 'all .18s', '&:hover': { transform: 'translateX(6px)', borderColor: 'primary.main' } }}
                  onClick={() => void startQuiz(t.tid)}
                >
                  <Box sx={{ width: 44, height: 44, borderRadius: 2, background: style.tint, display: 'grid', placeItems: 'center' }}>
                    <Typography className="font-display" fontWeight={800} color={style.ink}>
                      {t.count}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography fontWeight={800}>{t.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {t.count} question{t.count > 1 ? 's' : ''} with explanations
                    </Typography>
                  </Box>
                </Card>
              ))}
            </Box>
          </motion.div>
        )}

        {/* ============ QUIZ ============ */}
        {stage === 'quiz' && q && (
          <motion.div key="quiz" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Chip label={subject ? subjectName(subject, exam) : 'Mixed'} size="small" sx={{ background: style.gradient, color: 'white', fontWeight: 800 }} />
              <Typography variant="body2" color="text.secondary" fontWeight={700}>
                {idx + 1} / {queue.length}
              </Typography>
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
                  </CardContent>
                </Card>

                <Box sx={{ display: 'grid', gap: 1.5, mb: 2.5 }}>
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
                          onClick={() => !reveal && setPicked(i)}
                          sx={{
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
                                : `Not quite — answer is ${String.fromCharCode(65 + reveal.correctIndex)}`}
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
                  Practice complete
                </Typography>
                <Typography variant="h5" className="font-display" fontWeight={700} sx={{ mt: 0.5 }}>
                  {correctCount === queue.length
                    ? 'Perfect round! 🎯'
                    : correctCount / queue.length >= 0.7
                      ? 'Solid work! 💪'
                      : 'Good effort — now level up 📈'}
                </Typography>
              </Box>
              <CardContent sx={{ p: 4, textAlign: 'center' }}>
                <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                  <ScoreRing
                    value={correctCount}
                    max={queue.length}
                    size={180}
                    gradientFrom={correctCount / queue.length >= 0.7 ? '#10b981' : '#f59e0b'}
                    gradientTo={correctCount / queue.length >= 0.7 ? '#059669' : '#f97316'}
                    label="Score"
                  />
                </Box>
                <Typography color="text.secondary" sx={{ mb: 3 }}>
                  {wrongIds.length === 0
                    ? 'You got every question right — try a harder topic or a full mock next.'
                    : `${wrongIds.length} to review. Retry them now while the explanations are fresh.`}
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
                  {wrongIds.length > 0 && (
                    <Button variant="contained" color="secondary" startIcon={<Replay />} onClick={retryWrong}>
                      Retry {wrongIds.length} wrong
                    </Button>
                  )}
                  <Button variant="outlined" onClick={() => setStage('pick-subject')}>
                    New practice
                  </Button>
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
