'use client'

import { useEffect, useState, type FormEvent } from 'react'
import {
  Alert, Box, Button, Card, CardContent, Chip, Container, Divider, TextField, Typography,
} from '@mui/material'
import SettingsSuggest from '@mui/icons-material/SettingsSuggest'
import { motion } from 'framer-motion'
import { Link, useNavigate } from '../lib/router'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { getMe, type MePayload } from '../lib/cbt'
import { remote } from '../lib/cbt'
import { formatTarget, getExam, getSubject, subjectName } from '../lib/store'

const fadeUp = {
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: 'easeOut' as const },
}

export default function Settings() {
  const { profile, logout, updateProfile } = useAuth()
  const exam = getExam(profile?.examType)
  const navigate = useNavigate()
  const [fullName, setFullName] = useState(profile?.fullName ?? '')
  const [target, setTarget] = useState(String(profile?.targetScore || exam.target.default))
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [me, setMe] = useState<MePayload | null>(null)
  const [msg, setMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (remote) getMe().then(setMe).catch(() => undefined)
  }, [])

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    if (!profile) return
    setMsg(null)
    const value = Number(target)
    const { min, max } = exam.target
    if (!Number.isFinite(value) || value < min || value > max) {
      setMsg({ kind: 'error', text: `Your ${exam.label} target must be between ${formatTarget(exam, min)} and ${formatTarget(exam, max)}.` })
      return
    }
    setSaving(true)
    try {
      await updateProfile({ fullName: fullName.trim() || profile.fullName, targetScore: Math.round(value) })
      setMsg({ kind: 'success', text: 'Profile saved.' })
    } catch (err) {
      setMsg({ kind: 'error', text: err instanceof Error ? `Couldn't save your profile: ${err.message}` : "Couldn't save your profile. Try again." })
    } finally {
      setSaving(false)
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault()
    setMsg(null)
    if (password.length < 8) {
      setMsg({ kind: 'error', text: 'Password must be at least 8 characters.' })
      return
    }
    if (password !== password2) {
      setMsg({ kind: 'error', text: 'Passwords do not match.' })
      return
    }
    const { error } = await supabase!.auth.updateUser({ password })
    if (error) setMsg({ kind: 'error', text: error.message })
    else {
      setMsg({ kind: 'success', text: 'Password updated.' })
      setPassword('')
      setPassword2('')
    }
  }

  const planLabel = me?.plan.code
    ? me.plan.code.charAt(0).toUpperCase() + me.plan.code.slice(1)
    : 'Free'

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <motion.div {...fadeUp}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
          <SettingsSuggest color="primary" />
          <Typography variant="h4" className="font-display" fontWeight={700}>Settings</Typography>
        </Box>
        {msg && <Alert severity={msg.kind} sx={{ mb: 2.5 }}>{msg.text}</Alert>}

        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3.5 }}>
            <Typography variant="h6" className="font-display" mb={2}>Profile</Typography>
            <Box component="form" onSubmit={saveProfile} sx={{ display: 'grid', gap: 2.5 }}>
              <TextField label="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} fullWidth />
              <TextField
                label={exam.target.unit === 'score' ? 'Target score' : 'Target average (%)'}
                type="number"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                inputProps={{ min: exam.target.min, max: exam.target.max, step: exam.target.step, inputMode: 'numeric' }}
                helperText={exam.target.hint}
                fullWidth
              />
              <Box>
                <Typography variant="body2" color="text.secondary" mb={0.75}>Exam &amp; subjects</Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                  <Chip label={exam.label} color="primary" />
                  {(profile?.subjects ?? []).map((id) => {
                    const subject = getSubject(id)
                    return subject ? <Chip key={id} label={subjectName(subject, exam)} variant="outlined" /> : null
                  })}
                </Box>
                <Button component={Link} to="/onboarding" size="small" sx={{ mt: 1, px: 0 }}>
                  Change exam or subjects
                </Button>
              </Box>
              <Button type="submit" variant="contained" disabled={saving} sx={{ justifySelf: 'start' }}>
                {saving ? 'Saving…' : 'Save profile'}
              </Button>
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" className="font-display">Subscription</Typography>
              <Chip label={planLabel} color={me?.plan.code && me.plan.code !== 'free' ? 'success' : 'default'} />
            </Box>
            <Typography color="text.secondary" mb={2}>
              {me?.subscription
                ? `Active until ${new Date(me.subscription.currentPeriodEnd).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}. Plans are one-off payments — nothing renews automatically.`
                : 'You are on the Free plan — daily practice and mock allowances apply.'}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.5 }}>
              <Button component={Link} to="/upgrade" variant="contained">
                {me?.subscription ? 'Extend or change plan' : 'Upgrade plan'}
              </Button>
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3.5 }}>
            <Typography variant="h6" className="font-display" mb={2}>Change password</Typography>
            <Box component="form" onSubmit={changePassword} sx={{ display: 'grid', gap: 2.5 }}>
              <TextField label="New password" type="password" value={password}
                onChange={(e) => setPassword(e.target.value)} fullWidth />
              <TextField label="Confirm new password" type="password" value={password2}
                onChange={(e) => setPassword2(e.target.value)} fullWidth />
              <Button type="submit" variant="contained" sx={{ justifySelf: 'start' }}>
                Update password
              </Button>
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3.5 }}>
            <Typography variant="h6" className="font-display" mb={1}>Your data</Typography>
            <Typography color="text.secondary" mb={2} sx={{ lineHeight: 1.7 }}>
              You can ask for a copy of your data, or for your account and study history to be deleted, at any
              time. Email us from the address on this account and we will act within 30 days. See the{' '}
              <Link to="/privacy" style={{ color: 'inherit', fontWeight: 700 }}>
                Privacy Policy
              </Link>{' '}
              for details.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <Button
                component="a"
                href={`mailto:support@aceminds.name.ng?subject=${encodeURIComponent('Data export request')}`}
                variant="outlined"
              >
                Request my data
              </Button>
              <Button
                component="a"
                href={`mailto:support@aceminds.name.ng?subject=${encodeURIComponent('Delete my account')}`}
                variant="outlined"
                color="error"
              >
                Delete my account
              </Button>
            </Box>
          </CardContent>
        </Card>

        <Divider sx={{ mb: 3 }} />
        <Button
          color="error"
          variant="outlined"
          onClick={async () => {
            await logout()
            navigate('/')
          }}
        >
          Sign out
        </Button>
      </motion.div>
    </Container>
  )
}
