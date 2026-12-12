'use client'

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Slider,
  Typography,
} from '@mui/material'
import CheckCircle from '@mui/icons-material/CheckCircle'
import EmojiFlags from '@mui/icons-material/EmojiFlags'
import School from '@mui/icons-material/School'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { useNavigate } from '../lib/router'
import { useAuth } from '../lib/auth'
import { EXAM_TYPES, SUBJECTS } from '../lib/store'
import { GRADIENTS, SHADOWS } from '../theme'
import { DEFAULT_SUBJECT_STYLE, subjectStyle } from '../lib/visuals'

export default function Onboarding() {
  const { profile, saveOnboarding } = useAuth()
  const navigate = useNavigate()
  const [examType, setExamType] = useState('utme')
  const [subjects, setSubjects] = useState<string[]>(['eng', 'math'])
  const [target, setTarget] = useState(250)
  const [error, setError] = useState('')

  function toggleSubject(id: string) {
    setSubjects((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]))
  }

  async function finish() {
    if (subjects.length < 2) {
      setError('Choose at least two subjects.')
      return
    }
    await saveOnboarding({ examType, subjects, targetScore: target })
    navigate('/dashboard')
  }

  const steps = ['Exam', 'Subjects', 'Target']

  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <Typography variant="h4" className="font-display" sx={{ fontWeight: 700 }}>
          Welcome{profile ? `, ${profile.fullName.split(' ')[0]}` : ''} 👋
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Let's tailor AceMinds to your exam. Three quick picks.
        </Typography>

        {/* step pills */}
        <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
          {steps.map((s, i) => (
            <Box
              key={s}
              sx={{
                flex: 1,
                height: 8,
                borderRadius: 999,
                background: i < 3 ? GRADIENTS.primary : 'grey.200',
                opacity: 1,
              }}
            />
          ))}
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          {steps.map((s, i) => (
            <Typography key={s} variant="caption" color={i === 0 ? 'primary.main' : 'text.secondary'} sx={{ fontWeight: 700 }}>
              {i + 1}. {s}
            </Typography>
          ))}
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Step 1: exam */}
        <Card sx={{ mb: 2.5 }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 2 }}>
              <School color="primary" />
              <Typography variant="subtitle1" fontWeight={800}>
                Which exam are you preparing for?
              </Typography>
            </Box>
            <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' } }}>
              {EXAM_TYPES.map((t) => {
                const active = examType === t.id
                return (
                  <Box
                    key={t.id}
                    onClick={() => t.available && setExamType(t.id)}
                    sx={{
                      p: 2,
                      borderRadius: 3,
                      border: '2px solid',
                      borderColor: active ? 'primary.main' : 'grey.200',
                      bgcolor: active ? 'primary.main' : 'white',
                      color: active ? 'white' : 'text.primary',
                      cursor: t.available ? 'pointer' : 'not-allowed',
                      opacity: t.available ? 1 : 0.5,
                      textAlign: 'center',
                      transition: 'all .18s ease',
                      boxShadow: active ? SHADOWS.lift : 'none',
                      '&:hover': t.available ? { transform: 'translateY(-2px)', borderColor: 'primary.light' } : {},
                    }}
                  >
                    <Typography className="font-display" fontWeight={700} fontSize={17}>
                      {t.code}
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.85 }}>
                      {t.name}
                      {!t.available && ' · soon'}
                    </Typography>
                  </Box>
                )
              })}
            </Box>
          </CardContent>
        </Card>

        {/* Step 2: subjects */}
        <Card sx={{ mb: 2.5 }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
                <EmojiFlags color="primary" />
                <Typography variant="subtitle1" fontWeight={800}>
                  Your subjects
                </Typography>
              </Box>
              <Chip
                label={`${subjects.length} selected`}
                color={subjects.length >= 2 ? 'primary' : 'default'}
                size="small"
                variant="outlined"
              />
            </Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.2 }}>
              {SUBJECTS.map((s) => {
                const active = subjects.includes(s.id)
                const style = subjectStyle(s.id)
                const Icon = style.icon ?? DEFAULT_SUBJECT_STYLE.icon
                return (
                  <Chip
                    key={s.id}
                    icon={<Icon sx={{ color: active ? '#ffffff' : style.ink, fontSize: 18 }} />}
                    label={s.name}
                    onClick={() => toggleSubject(s.id)}
                    variant={active ? 'filled' : 'outlined'}
                    sx={{
                      py: 2.6,
                      px: 0.5,
                      fontSize: 14.5,
                      fontWeight: 700,
                      ...(active
                        ? { background: style.gradient, color: 'white', boxShadow: SHADOWS.soft }
                        : { borderColor: 'grey.300', color: 'text.primary', bgcolor: 'white' }),
                    }}
                  />
                )
              })}
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
              Pick at least 2 — you can change these any time.
            </Typography>
          </CardContent>
        </Card>

        {/* Step 3: target */}
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1 }}>
              <CheckCircle color="success" />
              <Typography variant="subtitle1" fontWeight={800}>
                Target score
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
                  {target}
                </Typography>
              </Box>
              <Box sx={{ flex: 1 }}>
                <Slider
                  value={target}
                  onChange={(_e, v) => setTarget(v as number)}
                  min={100}
                  max={400}
                  step={5}
                  marks={[
                    { value: 100, label: '100' },
                    { value: 250, label: '250' },
                    { value: 400, label: '400' },
                  ]}
                  sx={{
                    '& .MuiSlider-thumb': { width: 24, height: 24, bgcolor: 'secondary.main', border: '3px solid white', boxShadow: SHADOWS.amber },
                    '& .MuiSlider-track': { backgroundImage: GRADIENTS.amber, border: 0 },
                  }}
                />
                <Typography variant="caption" color="text.secondary">
                  Out of 400 — UTME scores are reported this way. Aim high; adjust anytime.
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>

        <Button variant="contained" size="large" fullWidth onClick={finish} sx={{ py: 1.5, fontSize: 17 }}>
          Go to my dashboard →
        </Button>
      </motion.div>
    </Container>
  )
}
