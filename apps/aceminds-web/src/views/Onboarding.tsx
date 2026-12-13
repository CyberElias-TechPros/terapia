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
  Slider,
  Typography,
} from '@mui/material'
import CheckCircle from '@mui/icons-material/CheckCircle'
import EmojiFlags from '@mui/icons-material/EmojiFlags'
import Lock from '@mui/icons-material/Lock'
import School from '@mui/icons-material/School'
import { motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '../lib/router'
import { useAuth } from '../lib/auth'
import {
  fetchExamAvailability,
  fetchPublishedCounts,
  staticAvailability,
  type ExamAvailability,
} from '../lib/catalog'
import {
  DEFAULT_EXAM_ID,
  EXAM_TYPES,
  formatTarget,
  getExam,
  subjectName,
  subjectsForExam,
  validateSubjects,
  type ExamType,
} from '../lib/store'
import { GRADIENTS, SHADOWS } from '../theme'
import { DEFAULT_SUBJECT_STYLE, subjectStyle } from '../lib/visuals'
import { track } from '../lib/analytics'

/** Keep a stored target inside the exam's range (a UTME 250 is not a valid percentage). */
function clampTarget(exam: ExamType, value: number | null | undefined): number {
  const t = exam.target
  if (typeof value !== 'number' || !Number.isFinite(value) || value < t.min || value > t.max) return t.default
  return value
}

export default function Onboarding() {
  const { profile, saveOnboarding } = useAuth()
  const navigate = useNavigate()

  // Returning users (Settings → "Change exam & subjects") start from their saved setup.
  const initialExam = getExam(profile?.examType || DEFAULT_EXAM_ID)
  const [examId, setExamId] = useState(initialExam.id)
  const exam = getExam(examId)
  const [subjects, setSubjects] = useState<string[]>(() => {
    const saved = (profile?.subjects ?? []).filter((id) => initialExam.subjectIds.includes(id))
    return Array.from(new Set([...initialExam.requiredSubjectIds, ...saved]))
  })
  const [target, setTarget] = useState(() => clampTarget(initialExam, profile?.targetScore))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  // Someone who already finished setup is editing it (from Settings) and can back out.
  const [editing] = useState(() => Boolean(profile?.examType && profile.subjects.length > 0))
  const [availability, setAvailability] = useState<ExamAvailability>(staticAvailability)
  const [counts, setCounts] = useState<Record<string, number> | null>(null)

  useEffect(() => {
    let alive = true
    fetchExamAvailability().then((a) => alive && setAvailability(a))
    fetchPublishedCounts().then((c) => alive && setCounts(c))
    return () => {
      alive = false
    }
  }, [])

  // A user's current exam stays selectable even if it has since been switched off.
  const isAvailable = (e: ExamType) => availability[e.id] === true || e.id === profile?.examType

  const examSubjects = useMemo(() => subjectsForExam(exam), [exam])
  const problem = validateSubjects(exam, subjects)
  const atMax = subjects.length >= exam.maxSubjects

  function chooseExam(next: ExamType) {
    if (!isAvailable(next) || next.id === examId) return
    setExamId(next.id)
    // Carry over the subjects the new board also offers; compulsory ones are always in.
    const kept = subjects.filter((id) => next.subjectIds.includes(id))
    setSubjects(Array.from(new Set([...next.requiredSubjectIds, ...kept])).slice(0, next.maxSubjects))
    setTarget(next.target.default)
    setError('')
  }

  function toggleSubject(id: string) {
    if (exam.requiredSubjectIds.includes(id)) return
    setError('')
    setSubjects((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id)
      if (prev.length >= exam.maxSubjects) return prev
      return [...prev, id]
    })
  }

  async function finish() {
    if (problem) {
      setError(problem)
      return
    }
    setSaving(true)
    setError('')
    try {
      await saveOnboarding({ examType: exam.id, subjects, targetScore: target })
      track('onboarding_complete', { exam: exam.id, subject_count: subjects.length })
      navigate(editing ? '/settings' : '/dashboard')
    } catch (e) {
      setError(
        e instanceof Error && e.message
          ? `We couldn't save your setup: ${e.message}`
          : "We couldn't save your setup. Check your connection and try again.",
      )
    } finally {
      setSaving(false)
    }
  }

  const steps = [
    { label: 'Exam', done: true },
    { label: 'Subjects', done: problem === null },
    { label: 'Target', done: problem === null },
  ]
  const countLabel =
    exam.minSubjects === exam.maxSubjects
      ? `${subjects.length} of ${exam.maxSubjects} selected`
      : `${subjects.length} selected (${exam.minSubjects}–${exam.maxSubjects})`

  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <Typography variant="h4" component="h1" className="font-display" sx={{ fontWeight: 700 }}>
          {editing
            ? 'Change your exam or subjects'
            : `Welcome${profile?.fullName ? `, ${profile.fullName.trim().split(/\s+/)[0]}` : ''} 👋`}
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {editing
            ? 'Your past results stay as they are. New practice and mocks use the subjects you pick here.'
            : "Let's tailor AceMinds to your exam. Three quick picks."}
        </Typography>

        {/* step pills */}
        <Box sx={{ display: 'flex', gap: 1, mb: 1 }} aria-hidden>
          {steps.map((s) => (
            <Box
              key={s.label}
              sx={{
                flex: 1,
                height: 8,
                borderRadius: 999,
                background: s.done ? GRADIENTS.primary : undefined,
                bgcolor: s.done ? undefined : 'grey.200',
                transition: 'background .2s ease',
              }}
            />
          ))}
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          {steps.map((s, i) => (
            <Typography
              key={s.label}
              variant="caption"
              color={s.done ? 'primary.main' : 'text.secondary'}
              sx={{ fontWeight: 700, flex: 1 }}
            >
              {i + 1}. {s.label}
            </Typography>
          ))}
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} role="alert">
            {error}
          </Alert>
        )}

        {/* Step 1: exam */}
        <Card sx={{ mb: 2.5 }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 2 }}>
              <School color="primary" />
              <Typography variant="subtitle1" component="h2" id="onb-exam-label" fontWeight={800}>
                Which exam are you preparing for?
              </Typography>
            </Box>
            <Box
              role="radiogroup"
              aria-labelledby="onb-exam-label"
              sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)', md: `repeat(${Math.min(EXAM_TYPES.length, 5)}, 1fr)` } }}
            >
              {EXAM_TYPES.map((t) => {
                const active = examId === t.id
                const available = isAvailable(t)
                return (
                  <ButtonBase
                    key={t.id}
                    role="radio"
                    aria-checked={active}
                    disabled={!available}
                    onClick={() => chooseExam(t)}
                    sx={{
                      p: 2,
                      borderRadius: 3,
                      border: '2px solid',
                      borderColor: active ? 'primary.main' : 'grey.200',
                      bgcolor: active ? 'primary.main' : 'white',
                      color: active ? 'white' : 'text.primary',
                      opacity: available ? 1 : 0.55,
                      display: 'flex',
                      flexDirection: 'column',
                      textAlign: 'center',
                      transition: 'all .18s ease',
                      boxShadow: active ? SHADOWS.lift : 'none',
                      '&:hover': available ? { transform: 'translateY(-2px)', borderColor: 'primary.light' } : {},
                      '&.Mui-focusVisible': { outline: '3px solid', outlineColor: 'secondary.main', outlineOffset: 2 },
                    }}
                  >
                    <Typography className="font-display" fontWeight={700} fontSize={17} component="span">
                      {t.label}
                    </Typography>
                    <Typography variant="caption" component="span" sx={{ opacity: 0.85 }}>
                      {available ? t.blurb : 'Coming soon'}
                    </Typography>
                  </ButtonBase>
                )
              })}
            </Box>
          </CardContent>
        </Card>

        {/* Step 2: subjects */}
        <Card sx={{ mb: 2.5 }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1, gap: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
                <EmojiFlags color="primary" />
                <Typography variant="subtitle1" component="h2" id="onb-subjects-label" fontWeight={800}>
                  Your {exam.label} subjects
                </Typography>
              </Box>
              <Chip
                label={countLabel}
                color={problem === null ? 'primary' : 'default'}
                size="small"
                variant="outlined"
                aria-live="polite"
              />
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {exam.subjectHint}
            </Typography>
            <Box role="group" aria-labelledby="onb-subjects-label" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.2 }}>
              {examSubjects.map((s) => {
                const active = subjects.includes(s.id)
                const required = exam.requiredSubjectIds.includes(s.id)
                const style = subjectStyle(s.id)
                const Icon = required ? Lock : (style.icon ?? DEFAULT_SUBJECT_STYLE.icon)
                // Only label a subject "soon" when we positively know it has no published questions.
                const empty = counts !== null && (counts[s.code.toUpperCase()] ?? 0) === 0
                const blocked = !active && atMax
                return (
                  <Chip
                    key={s.id}
                    icon={<Icon sx={{ color: active ? '#ffffff !important' : `${style.ink} !important`, fontSize: 18 }} />}
                    label={`${subjectName(s, exam)}${empty ? ' · soon' : ''}`}
                    onClick={() => toggleSubject(s.id)}
                    aria-pressed={active}
                    aria-disabled={required || blocked}
                    title={
                      required
                        ? `Compulsory for ${exam.label}`
                        : blocked
                          ? `You already have ${exam.maxSubjects} subjects — remove one first`
                          : empty
                            ? 'Questions for this subject are still being reviewed'
                            : undefined
                    }
                    variant={active ? 'filled' : 'outlined'}
                    sx={{
                      py: 2.6,
                      px: 0.5,
                      fontSize: 14.5,
                      fontWeight: 700,
                      opacity: blocked ? 0.5 : 1,
                      cursor: required || blocked ? 'default' : 'pointer',
                      ...(active
                        ? { background: style.gradient, color: 'white', boxShadow: SHADOWS.soft }
                        : { borderColor: 'grey.300', color: 'text.primary', bgcolor: 'white' }),
                    }}
                  />
                )
              })}
            </Box>
            <Typography
              variant="caption"
              color={problem ? 'warning.main' : 'text.secondary'}
              sx={{ display: 'block', mt: 1.5, fontWeight: problem ? 700 : 400 }}
            >
              {problem ?? 'Looks good — you can change these any time in Settings.'}
            </Typography>
          </CardContent>
        </Card>

        {/* Step 3: target */}
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1 }}>
              <CheckCircle color="success" />
              <Typography variant="subtitle1" component="h2" id="onb-target-label" fontWeight={800}>
                Target {exam.target.unit === 'score' ? 'score' : 'average'}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <Box
                sx={{
                  minWidth: 96,
                  height: 96,
                  borderRadius: 4,
                  background: GRADIENTS.amber,
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: SHADOWS.amber,
                }}
              >
                <Typography className="font-display" sx={{ fontSize: 34, fontWeight: 700, color: '#111827' }}>
                  {exam.target.unit === 'score' ? target : `${target}%`}
                </Typography>
              </Box>
              <Box sx={{ flex: 1 }}>
                <Slider
                  value={target}
                  onChange={(_e, v) => setTarget(v as number)}
                  min={exam.target.min}
                  max={exam.target.max}
                  step={exam.target.step}
                  aria-labelledby="onb-target-label"
                  getAriaValueText={(v) => formatTarget(exam, v)}
                  marks={[exam.target.min, exam.target.default, exam.target.max].map((v) => ({
                    value: v,
                    label: exam.target.unit === 'score' ? String(v) : `${v}%`,
                  }))}
                  sx={{
                    '& .MuiSlider-thumb': { width: 24, height: 24, bgcolor: 'secondary.main', border: '3px solid white', boxShadow: SHADOWS.amber },
                    '& .MuiSlider-track': { backgroundImage: GRADIENTS.amber, border: 0 },
                  }}
                />
                <Typography variant="caption" color="text.secondary">
                  {exam.target.hint}
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>

        <Button
          variant="contained"
          size="large"
          fullWidth
          onClick={finish}
          disabled={saving}
          sx={{ py: 1.5, fontSize: 17 }}
        >
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Go to my dashboard →'}
        </Button>
        {editing && (
          <Button fullWidth size="large" color="inherit" disabled={saving} onClick={() => navigate('/settings')} sx={{ mt: 1 }}>
            Cancel — keep my current setup
          </Button>
        )}
      </motion.div>
    </Container>
  )
}
