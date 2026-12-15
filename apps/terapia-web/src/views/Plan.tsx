'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Box, Button, IconButton, Link as MuiLink, TextField, Typography } from '@mui/material'
import Add from '@mui/icons-material/Add'
import DeleteOutline from '@mui/icons-material/DeleteOutline'
import PhoneOutlined from '@mui/icons-material/PhoneOutlined'
import PrintOutlined from '@mui/icons-material/PrintOutlined'
import { PrivateNote, whenText } from '../components/bits'
import { tokens } from '../theme'
import { MAX_CONTACTS, getState, newId, planHasContent, savePlan, type Plan as PlanData } from '../lib/store'

/**
 * The person's own plan for harder days: the five headings the lesson "Your own plan for
 * harder days" gives, in one place, with the people they would ring one tap away. It is their
 * plan in their words. It is not a risk assessment and Terapia does not read it.
 */
type Draft = Omit<PlanData, 'updatedAt'>

const SECTIONS: { key: 'earlySigns' | 'helps' | 'worsens' | 'moreHelp'; label: string; hint: string }[] = [
  { key: 'earlySigns', label: 'My early signs', hint: 'What I notice first when things are slipping. For example sleeping badly, avoiding calls, snapping at people.' },
  { key: 'helps', label: 'What has helped before', hint: 'The exercises, activities and people that made a difference.' },
  { key: 'worsens', label: 'What tends to make it worse', hint: 'So I can go gently with those.' },
  { key: 'moreHelp', label: 'When I will get more help', hint: 'What would tell me this is more than I should handle alone.' },
]

/** Only digits, and a plus sign at the start, go into a "call" link. */
export function telHref(phone: string): string | null {
  const trimmed = phone.trim()
  const digits = trimmed.replace(/[^\d]/g, '')
  if (digits.length < 3 || digits.length > 15) return null
  return `tel:${trimmed.startsWith('+') ? '+' : ''}${digits}`
}

export default function Plan() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const latest = useRef<Draft | null>(null)
  const dirty = useRef(false)
  const focusContact = useRef<string | null>(null)

  useEffect(() => {
    const { updatedAt, ...rest } = getState().plan
    setDraft(rest)
    setSavedAt(updatedAt)
  }, [])

  // Save a moment after the person stops typing, and again when they leave the page.
  useEffect(() => {
    if (!draft || !dirty.current) return
    latest.current = draft
    const timer = window.setTimeout(() => {
      savePlan(draft)
      dirty.current = false
      setSavedAt(new Date().toISOString())
    }, 400)
    return () => window.clearTimeout(timer)
  }, [draft])
  useEffect(
    () => () => {
      if (latest.current && dirty.current) savePlan(latest.current)
    },
    [],
  )

  useEffect(() => {
    if (!focusContact.current) return
    document.getElementById(`contact-name-${focusContact.current}`)?.focus()
    focusContact.current = null
  })

  if (!draft) return null

  const change = (patch: Partial<Draft>) => {
    dirty.current = true
    setDraft((d) => (d ? { ...d, ...patch } : d))
  }
  const addContact = () => {
    if (draft.contacts.length >= MAX_CONTACTS) return
    const id = newId()
    focusContact.current = id
    change({ contacts: [...draft.contacts, { id, name: '', phone: '' }] })
  }
  const hasAnything = planHasContent({ ...draft, updatedAt: null })

  return (
    <>
      <Typography variant="h1">My plan for harder days</Typography>
      <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>
        Hard days come back, and that does not undo what you have learned. A short plan, written on a steadier day, makes it easier to act when thinking clearly is difficult.{' '}
        <MuiLink component={Link} href="/learn/keeping-going" className="no-print">
          Read the lesson
        </MuiLink>
      </Typography>
      <Box sx={{ mt: 2 }} className="no-print">
        <PrivateNote />
      </Box>

      {SECTIONS.slice(0, 3).map((s) => (
        <TextField
          key={s.key}
          label={s.label}
          helperText={s.hint}
          value={draft[s.key]}
          onChange={(e) => change({ [s.key]: e.target.value })}
          fullWidth
          multiline
          minRows={3}
          sx={{ mt: 3 }}
          inputProps={{ maxLength: 2000, autoCapitalize: 'sentences' }}
          FormHelperTextProps={{ sx: { fontSize: '0.875rem', mx: 0.5 } }}
        />
      ))}

      <Typography variant="h2" sx={{ mt: 5 }}>
        Who I can contact
      </Typography>
      <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
        One or two people you trust, and their numbers. These stay on this device like everything else.
      </Typography>
      <Box component="ul" aria-label="People I can contact" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2, display: 'grid', gap: 2 }}>
        {draft.contacts.map((c, i) => {
          const href = telHref(c.phone)
          return (
            <Box component="li" key={c.id} sx={{ p: 2, borderRadius: '16px', border: `1px solid ${tokens.outlineVariant}`, bgcolor: tokens.surfaceLowest }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
                <TextField
                  id={`contact-name-${c.id}`}
                  label={`Name of person ${i + 1}`}
                  value={c.name}
                  onChange={(e) => change({ contacts: draft.contacts.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)) })}
                  fullWidth
                  autoComplete="off"
                  inputProps={{ maxLength: 60 }}
                />
                <TextField
                  label={`Phone number of person ${i + 1}`}
                  value={c.phone}
                  onChange={(e) => change({ contacts: draft.contacts.map((x) => (x.id === c.id ? { ...x, phone: e.target.value } : x)) })}
                  fullWidth
                  autoComplete="off"
                  type="tel"
                  inputProps={{ maxLength: 30, inputMode: 'tel' }}
                />
              </Box>
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }} className="no-print">
                {href && (
                  <Button component="a" href={href} variant="outlined" size="small" startIcon={<PhoneOutlined />}>
                    Call {c.name.trim() || 'this number'}
                  </Button>
                )}
                <IconButton
                  onClick={() => change({ contacts: draft.contacts.filter((x) => x.id !== c.id) })}
                  aria-label={`Remove person ${i + 1}${c.name.trim() ? `, ${c.name.trim()}` : ''}`}
                  sx={{ width: 44, height: 44, color: 'text.secondary', ml: 'auto' }}
                >
                  <DeleteOutline />
                </IconButton>
              </Box>
            </Box>
          )
        })}
      </Box>
      {draft.contacts.length < MAX_CONTACTS && (
        <Button onClick={addContact} startIcon={<Add />} variant="outlined" sx={{ mt: 2 }} className="no-print">
          Add a person
        </Button>
      )}

      {SECTIONS.slice(3).map((s) => (
        <TextField
          key={s.key}
          label={s.label}
          helperText={s.hint}
          value={draft[s.key]}
          onChange={(e) => change({ [s.key]: e.target.value })}
          fullWidth
          multiline
          minRows={3}
          sx={{ mt: 4 }}
          inputProps={{ maxLength: 2000, autoCapitalize: 'sentences' }}
          FormHelperTextProps={{ sx: { fontSize: '0.875rem', mx: 0.5 } }}
        />
      ))}

      <Typography variant="caption" role="status" sx={{ display: 'block', mt: 1.5, color: 'text.secondary', minHeight: 20 }} className="no-print">
        {savedAt && hasAnything ? `Saved as you write. Last saved ${whenText(savedAt).toLowerCase()}.` : 'Saved as you write.'}
      </Typography>

      <Box sx={{ mt: 3, p: 2.5, borderRadius: '16px', bgcolor: tokens.crisisContainer, color: tokens.onCrisisContainer }}>
        <Typography variant="body2" sx={{ color: 'inherit' }}>
          Self-help has limits. If your mood stays very low for two weeks or more, if daily life is getting harder to manage, or if you have thoughts of harming yourself, please speak to a
          doctor or a mental health professional. If you are in danger now, open{' '}
          <MuiLink component={Link} href="/crisis" sx={{ color: 'inherit', fontWeight: 700 }}>
            crisis support
          </MuiLink>
          .
        </Typography>
      </Box>

      <Box sx={{ mt: 3 }} className="no-print">
        <Button onClick={() => window.print()} variant="outlined" startIcon={<PrintOutlined />}>
          Print my plan
        </Button>
        <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
          A piece of paper works just as well as a phone. Keep it somewhere you will find it.
        </Typography>
      </Box>
    </>
  )
}
