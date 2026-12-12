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

const fadeUp = {
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: 'easeOut' as const },
}

export default function Settings() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState(profile?.fullName ?? '')
  const [target, setTarget] = useState(String(profile?.targetScore ?? 250))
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
    if (!supabase || !profile) return
    setSaving(true)
    setMsg(null)
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim() || profile.fullName, target_score: Number(target) || profile.targetScore })
      .eq('id', profile.id)
    setSaving(false)
    setMsg(error
      ? { kind: 'error', text: error.message }
      : { kind: 'success', text: 'Profile saved.' })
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
              <TextField label="Target score" type="number" value={target}
                onChange={(e) => setTarget(e.target.value)}
                helperText="UTME is scored out of 400" fullWidth />
              <Box>
                <Typography variant="body2" color="text.secondary" mb={0.5}>Exam type</Typography>
                <Chip label={(profile?.examType ?? '').toUpperCase() || '—'} />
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
                ? `Active until ${new Date(me.subscription.currentPeriodEnd).toLocaleDateString()} · ₦`
                : 'You are on the Free plan — daily practice and mock allowances apply.'}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.5 }}>
              <Button component={Link} to="/upgrade" variant="contained">Upgrade plan</Button>
              {me?.subscription && (
                <Button component={Link} to="/upgrade" variant="outlined">Manage billing</Button>
              )}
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
