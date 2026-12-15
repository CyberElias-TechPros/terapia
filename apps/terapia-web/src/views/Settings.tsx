'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Alert, Box, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Link as MuiLink, Switch, TextField, Typography } from '@mui/material'
import DownloadOutlined from '@mui/icons-material/DownloadOutlined'
import { tokens } from '../theme'
import { buildExport, deleteEverything, saveProfile, savePreferences, useAppState, useStorageWorks, type ConsentType } from '../lib/store'

const CONSENT_TEXT: Record<ConsentType, string> = {
  age_18_plus: 'I am 18 or older.',
  wellness_disclaimer: 'Terapia is educational self-help, not therapy, a diagnosis or an emergency service.',
  device_storage: 'Terapia may keep what I write in this browser, on this device.',
}

const DATE = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card component="section" sx={{ mt: 3 }}>
      <CardContent sx={{ p: { xs: 2.5, md: 3 }, '&:last-child': { pb: { xs: 2.5, md: 3 } } }}>
        <Typography variant="h2" sx={{ fontSize: '1.375rem', mb: 1.5 }}>
          {title}
        </Typography>
        {children}
      </CardContent>
    </Card>
  )
}

export default function Settings() {
  const state = useAppState()
  const storageWorks = useStorageWorks()
  const [name, setName] = useState('')
  const [nameSaved, setNameSaved] = useState(false)
  const [asking, setAsking] = useState(false)
  const [downloaded, setDownloaded] = useState(false)

  const storedName = state?.profile?.displayName ?? ''
  useEffect(() => setName(storedName), [storedName])

  if (!state) return null

  const download = () => {
    const file = new Blob([JSON.stringify(buildExport(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = `terapia-my-data-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setDownloaded(true)
  }

  const wipe = () => {
    deleteEverything()
    // A full page load, so nothing that was on screen stays in memory.
    window.location.replace('/')
  }

  const counts = [
    `${state.thoughtRecords.length} thought ${state.thoughtRecords.length === 1 ? 'record' : 'records'}`,
    `${state.moods.length} mood ${state.moods.length === 1 ? 'check-in' : 'check-ins'}`,
    `${state.journal.length} journal ${state.journal.length === 1 ? 'entry' : 'entries'}`,
  ].join(', ')

  return (
    <>
      <Typography variant="h1">Settings and privacy</Typography>
      <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>Everything here applies to this browser on this device only.</Typography>

      {!storageWorks && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          This browser is not letting Terapia save anything, which often happens in a private window. Your notes will be gone when you close the page.
        </Alert>
      )}

      <Section title="About you">
        <Box component="form" onSubmit={(e) => { e.preventDefault(); saveProfile({ displayName: name.trim().slice(0, 40) }); setNameSaved(true) }} sx={{ display: 'flex', gap: 1.5, flexDirection: { xs: 'column', sm: 'row' }, alignItems: { sm: 'flex-start' } }}>
          <TextField
            label="Name or nickname (optional)"
              helperText="What Terapia should call you."
            value={name}
            onChange={(e) => { setName(e.target.value); setNameSaved(false) }}
            fullWidth
            autoComplete="off"
            inputProps={{ maxLength: 40 }}
          />
          <Button type="submit" variant="outlined" size="large" sx={{ minHeight: 56, whiteSpace: 'nowrap' }}>
            Save name
          </Button>
        </Box>
        <Typography variant="caption" role="status" sx={{ display: 'block', mt: 1, color: 'text.secondary', minHeight: 20 }}>
          {nameSaved ? 'Saved.' : ''}
        </Typography>
      </Section>

      <Section title="Comfort">
        <FormControlLabel
          control={<Switch checked={state.preferences.largeText} onChange={(e) => savePreferences({ largeText: e.target.checked })} />}
          label="Larger text"
          sx={{ display: 'flex', justifyContent: 'space-between', ml: 0, minHeight: 48 }}
          labelPlacement="start"
        />
        <FormControlLabel
          control={<Switch checked={state.preferences.reducedMotion} onChange={(e) => savePreferences({ reducedMotion: e.target.checked })} />}
          label="Less motion"
          sx={{ display: 'flex', justifyContent: 'space-between', ml: 0, minHeight: 48 }}
          labelPlacement="start"
        />
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          Terapia also follows your device&rsquo;s own &ldquo;reduce motion&rdquo; setting.
        </Typography>
      </Section>

      <Section title="Your data">
        <Typography>
          Terapia holds {counts}, your settings and your agreement. All of it is in this browser on this device and nowhere else.{' '}
          <MuiLink component={Link} href="/privacy">
            Read the privacy page
          </MuiLink>
          .
        </Typography>
        <Box sx={{ mt: 2.5, display: 'flex', gap: 1.5, flexDirection: { xs: 'column', sm: 'row' } }}>
          <Button onClick={download} variant="outlined" size="large" startIcon={<DownloadOutlined />}>
            Download my data
          </Button>
          <Button onClick={() => setAsking(true)} variant="outlined" color="error" size="large">
            Delete everything
          </Button>
        </Box>
        <Typography variant="caption" role="status" sx={{ display: 'block', mt: 1, color: 'text.secondary', minHeight: 20 }}>
          {downloaded ? 'Your file has been saved to this device. It contains your private notes, so keep it somewhere safe.' : ''}
        </Typography>
      </Section>

      <Section title="Your agreement">
        <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'grid', gap: 1 }}>
          {state.consents.map((c) => (
            <li key={c.id}>
              <Typography>{CONSENT_TEXT[c.type] ?? c.type}</Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Agreed on {DATE.format(new Date(c.grantedAt))} · wording of {c.version}
              </Typography>
            </li>
          ))}
        </Box>
        <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>
          To withdraw your agreement, use &ldquo;Delete everything&rdquo;. That removes your notes and the agreement together, and Terapia stops keeping anything.
        </Typography>
      </Section>

      <Box sx={{ mt: 3, p: 2.5, borderRadius: '16px', bgcolor: tokens.surfaceLow }}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          <MuiLink component={Link} href="/about">
            What Terapia is and is not
          </MuiLink>{' '}
          ·{' '}
          <MuiLink component={Link} href="/crisis">
            Crisis support
          </MuiLink>
        </Typography>
      </Box>

      <Dialog open={asking} onClose={() => setAsking(false)} aria-labelledby="wipe-title" maxWidth="xs" fullWidth>
        <DialogTitle id="wipe-title" sx={{ fontFamily: 'var(--font-heading), Georgia, serif', fontWeight: 600 }}>
          Delete everything?
        </DialogTitle>
        <DialogContent>
          <Typography>
            This removes {counts}, your settings and your agreement from this device. There is no copy anywhere else, so it cannot be undone.
          </Typography>
          <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary' }}>
            If you would like a copy first, close this and choose &ldquo;Download my data&rdquo;.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
          <Button onClick={() => setAsking(false)} variant="outlined" autoFocus>
            Keep my data
          </Button>
          <Button onClick={wipe} variant="contained" color="error">
            Delete everything
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
