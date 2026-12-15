'use client'

import { useEffect, useState, type FormEvent } from 'react'
import {
  Alert, Box, Button, Card, CardContent, Chip, Container, Dialog, DialogActions, DialogContent, DialogContentText,
  DialogTitle, Divider, TextField, Typography,
} from '@mui/material'
import SettingsSuggest from '@mui/icons-material/SettingsSuggest'
import { motion } from 'framer-motion'
import { Link, useNavigate } from '../lib/router'
import { useAuth } from '../lib/auth'
import { exportAccount, getMe, remote, type MePayload } from '../lib/cbt'
import { loadResults } from '../lib/progress'
import { formatTarget, getExam, getSubject, subjectName } from '../lib/store'

const SUPPORT_EMAIL = 'support@aceminds.name.ng'

const fadeUp = {
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: 'easeOut' as const },
}

type Note = { kind: 'success' | 'error'; text: string } | null

export default function Settings() {
  const { profile, logout, updateProfile, changePassword, deleteAccount, demoMode, isAdmin } = useAuth()
  const exam = getExam(profile?.examType)
  const navigate = useNavigate()
  const [fullName, setFullName] = useState(profile?.fullName ?? '')
  const [target, setTarget] = useState(String(profile?.targetScore || exam.target.default))
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [me, setMe] = useState<MePayload | null>(null)
  const [meFailed, setMeFailed] = useState(false)
  // Each card reports next to its own button, so feedback is never off-screen.
  const [profileNote, setProfileNote] = useState<Note>(null)
  const [passwordNote, setPasswordNote] = useState<Note>(null)
  const [dataNote, setDataNote] = useState<Note>(null)
  const [saving, setSaving] = useState(false)
  const [changing, setChanging] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteText, setDeleteText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    if (!remote) return
    let alive = true
    getMe()
      .then((m) => alive && setMe(m))
      .catch(() => alive && setMeFailed(true))
    return () => {
      alive = false
    }
  }, [])

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    if (!profile) return
    setProfileNote(null)
    const name = fullName.trim().replace(/\s+/g, ' ')
    if (name.length < 2) {
      setProfileNote({ kind: 'error', text: 'Enter your name (at least 2 characters).' })
      return
    }
    const value = Number(target)
    const { min, max } = exam.target
    if (!Number.isFinite(value) || value < min || value > max) {
      setProfileNote({ kind: 'error', text: `Your ${exam.label} target must be between ${formatTarget(exam, min)} and ${formatTarget(exam, max)}.` })
      return
    }
    setSaving(true)
    try {
      await updateProfile({ fullName: name, targetScore: Math.round(value) })
      setFullName(name)
      setProfileNote({ kind: 'success', text: 'Profile saved.' })
    } catch (err) {
      setProfileNote({ kind: 'error', text: err instanceof Error && err.message ? `Couldn't save your profile: ${err.message}` : "Couldn't save your profile. Try again." })
    } finally {
      setSaving(false)
    }
  }

  async function onChangePassword(e: FormEvent) {
    e.preventDefault()
    setPasswordNote(null)
    if (password.length < 8) {
      setPasswordNote({ kind: 'error', text: 'Password must be at least 8 characters.' })
      return
    }
    if (password !== password2) {
      setPasswordNote({ kind: 'error', text: 'Passwords do not match.' })
      return
    }
    setChanging(true)
    try {
      await changePassword(password)
      setPasswordNote({ kind: 'success', text: 'Password updated. Use the new one next time you log in.' })
      setPassword('')
      setPassword2('')
    } catch (err) {
      setPasswordNote({ kind: 'error', text: err instanceof Error && err.message ? err.message : "Couldn't update your password. Try again." })
    } finally {
      setChanging(false)
    }
  }

  /** Download everything we hold about this account as one JSON file. */
  async function downloadData() {
    setDataNote(null)
    setExporting(true)
    try {
      const data = remote
        ? await exportAccount()
        : { exportedAt: new Date().toISOString(), note: 'Demo mode — this data exists only in this browser.', profile, results: loadResults() }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `aceminds-my-data-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
      setDataNote({ kind: 'success', text: 'Your data file has been downloaded.' })
    } catch (err) {
      setDataNote({
        kind: 'error',
        text: `${err instanceof Error && err.message ? err.message : "We couldn't prepare your data."} You can also email ${SUPPORT_EMAIL} and we will send it within 30 days.`,
      })
    } finally {
      setExporting(false)
    }
  }

  const email = profile?.email ?? ''
  const deleteMatches = email !== '' && deleteText.trim().toLowerCase() === email.toLowerCase()

  async function confirmDelete() {
    if (!deleteMatches || deleting) return
    setDeleteError('')
    setDeleting(true)
    try {
      await deleteAccount()
      // A full page load: nothing from the deleted account stays in memory, and the
      // signed-out redirect of the page guard cannot race this one.
      window.location.replace('/login?deleted=1')
    } catch (err) {
      const code = (err as { code?: string })?.code
      setDeleteError(
        code === 'admin_account'
          ? `Admin accounts can't be deleted from here, so the question bank is never left without a reviewer. Email ${SUPPORT_EMAIL}.`
          : `${err instanceof Error && err.message ? err.message : "We couldn't delete your account."} Nothing was removed. Try again, or email ${SUPPORT_EMAIL}.`,
      )
      setDeleting(false)
    }
  }

  async function signOut() {
    setSigningOut(true)
    try {
      await logout()
    } catch {
      // The local session is cleared either way.
    }
    navigate('/')
  }

  const planLabel = me?.plan.code
    ? me.plan.code.charAt(0).toUpperCase() + me.plan.code.slice(1)
    : 'Free'

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <motion.div {...fadeUp}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
          <SettingsSuggest color="primary" />
          <Typography variant="h4" component="h1" className="font-display" fontWeight={700}>Settings</Typography>
        </Box>

        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3.5 }}>
            <Typography variant="h6" component="h2" className="font-display" mb={2}>Profile</Typography>
            <Box component="form" onSubmit={saveProfile} sx={{ display: 'grid', gap: 2.5 }}>
              <TextField
                label="Email"
                value={email}
                fullWidth
                disabled
                helperText={`This is the address you log in with. To change it, email ${SUPPORT_EMAIL} from this address.`}
              />
              <TextField
                label="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                inputProps={{ maxLength: 80, autoComplete: 'name' }}
                fullWidth
              />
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
              {profileNote && <Alert severity={profileNote.kind} role={profileNote.kind === 'error' ? 'alert' : 'status'}>{profileNote.text}</Alert>}
              <Button type="submit" variant="contained" disabled={saving} sx={{ justifySelf: 'start' }}>
                {saving ? 'Saving…' : 'Save profile'}
              </Button>
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" component="h2" className="font-display">Subscription</Typography>
              {(me || !remote) && <Chip label={planLabel} color={me?.plan.code && me.plan.code !== 'free' ? 'success' : 'default'} />}
            </Box>
            <Typography color="text.secondary" mb={2}>
              {me?.subscription
                ? `Active until ${new Date(me.subscription.currentPeriodEnd).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}. Plans are one-off payments — nothing renews automatically.`
                : meFailed
                  ? "We couldn't load your plan just now. Open the plans page to see it."
                  : remote && !me
                    ? 'Loading your plan…'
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
            <Typography variant="h6" component="h2" className="font-display" mb={2}>Change password</Typography>
            <Box component="form" onSubmit={onChangePassword} sx={{ display: 'grid', gap: 2.5 }}>
              <TextField label="New password" type="password" value={password} autoComplete="new-password"
                helperText="At least 8 characters."
                onChange={(e) => setPassword(e.target.value)} fullWidth />
              <TextField label="Confirm new password" type="password" value={password2} autoComplete="new-password"
                onChange={(e) => setPassword2(e.target.value)} fullWidth />
              {passwordNote && <Alert severity={passwordNote.kind} role={passwordNote.kind === 'error' ? 'alert' : 'status'}>{passwordNote.text}</Alert>}
              <Button type="submit" variant="contained" disabled={changing || !password} sx={{ justifySelf: 'start' }}>
                {changing ? 'Updating…' : 'Update password'}
              </Button>
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3.5 }}>
            <Typography variant="h6" component="h2" className="font-display" mb={1}>Your data</Typography>
            <Typography color="text.secondary" mb={2} sx={{ lineHeight: 1.7 }}>
              Download a copy of everything we hold about you, or delete your account and study history for good.
              Both happen straight away. See the{' '}
              <Link to="/privacy" style={{ color: 'inherit', fontWeight: 700 }}>
                Privacy Policy
              </Link>{' '}
              for details, or email{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} style={{ color: 'inherit', fontWeight: 700 }}>
                {SUPPORT_EMAIL}
              </a>{' '}
              if you need help.
            </Typography>
            {dataNote && <Alert severity={dataNote.kind} role={dataNote.kind === 'error' ? 'alert' : 'status'} sx={{ mb: 2 }}>{dataNote.text}</Alert>}
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <Button variant="outlined" onClick={() => void downloadData()} disabled={exporting}>
                {exporting ? 'Preparing…' : 'Download my data'}
              </Button>
              <Button
                variant="outlined"
                color="error"
                onClick={() => {
                  setDeleteText('')
                  setDeleteError('')
                  setDeleteOpen(true)
                }}
              >
                Delete my account
              </Button>
            </Box>
          </CardContent>
        </Card>

        <Divider sx={{ mb: 3 }} />
        <Button color="error" variant="outlined" onClick={() => void signOut()} disabled={signingOut}>
          {signingOut ? 'Signing out…' : 'Sign out'}
        </Button>
      </motion.div>

      <Dialog open={deleteOpen} onClose={() => !deleting && setDeleteOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle className="font-display" sx={{ fontWeight: 700 }}>Delete your account?</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            This permanently removes your profile, mock results, practice history and streak. It cannot be undone
            {me?.subscription ? ', and the time left on your paid plan is lost — payments are not refunded' : ''}.
            {!demoMode && ' Payment receipts are kept without your name, as the law requires.'}
          </DialogContentText>
          {isAdmin && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              This is an admin account. It has to be removed by the site owner.
            </Alert>
          )}
          <Typography variant="body2" sx={{ mb: 1.5, overflowWrap: 'anywhere' }}>
            To confirm, type your email address: <b>{email}</b>
          </Typography>
          <TextField
            label="Your email address"
            type="email"
            value={deleteText}
            onChange={(e) => setDeleteText(e.target.value)}
            autoComplete="off"
            fullWidth
            disabled={deleting}
          />
          {deleteError && <Alert severity="error" role="alert" sx={{ mt: 2 }}>{deleteError}</Alert>}
        </DialogContent>
        <DialogActions sx={{ pb: 2.5, px: 3 }}>
          <Button onClick={() => setDeleteOpen(false)} disabled={deleting}>Keep my account</Button>
          <Button color="error" variant="contained" disabled={!deleteMatches || deleting} onClick={() => void confirmDelete()}>
            {deleting ? 'Deleting…' : 'Delete for good'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}
