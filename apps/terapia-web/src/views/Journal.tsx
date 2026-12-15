'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Box, Button, Card, CardContent, Chip, InputAdornment, TextField, Typography } from '@mui/material'
import Add from '@mui/icons-material/Add'
import Search from '@mui/icons-material/Search'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Eyebrow, PrivateNote, whenText } from '../components/bits'
import { tokens } from '../theme'
import { JOURNAL_PROMPTS } from '../lib/content'
import { deleteJournalEntry, getState, newId, saveJournalEntry, useAppState, type JournalEntry } from '../lib/store'
import { queryParam } from '../lib/url'

interface Draft {
  id: string
  title: string
  body: string
  tags: string
}

const tagList = (text: string) =>
  text
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)

const firstLine = (entry: JournalEntry) => entry.title || entry.body.trim().split('\n')[0]?.slice(0, 80) || 'Untitled'

export default function Journal() {
  const state = useAppState()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<string | null>(null)
  const latest = useRef<Draft | null>(null)
  const bodyField = useRef<HTMLTextAreaElement>(null)
  const newButton = useRef<HTMLButtonElement>(null)

  const startNew = (promptId?: string) => {
    const prompt = JOURNAL_PROMPTS.find((p) => p.id === promptId)
    setDraft({ id: newId(), title: prompt?.title ?? '', body: prompt?.starter ?? '', tags: prompt?.tag ?? '' })
  }

  // Lessons link here with ?prompt=… to open the matching prompt straight away.
  useEffect(() => {
    const prompt = queryParam('prompt')
    if (prompt && JOURNAL_PROMPTS.some((p) => p.id === prompt)) startNew(prompt)
  }, [])

  const persist = (d: Draft) => {
    const untouchedPrompt = JOURNAL_PROMPTS.some((p) => p.starter === d.body)
    const exists = getState().journal.some((j) => j.id === d.id)
    // Keep an entry once the person has written something of their own.
    if (!d.body.trim() || (untouchedPrompt && !exists)) {
      if (exists && !d.body.trim() && !d.title.trim()) deleteJournalEntry(d.id)
      return
    }
    saveJournalEntry({ id: d.id, title: d.title, body: d.body, tags: tagList(d.tags) })
  }

  // Save a moment after typing stops, and when leaving the page.
  useEffect(() => {
    latest.current = draft
    if (!draft) return
    const timer = window.setTimeout(() => persist(draft), 400)
    return () => window.clearTimeout(timer)
  }, [draft])
  useEffect(
    () => () => {
      if (latest.current) persist(latest.current)
    },
    [],
  )

  const editing = draft?.id
  useEffect(() => {
    if (editing) bodyField.current?.focus()
  }, [editing])

  const entries = state?.journal ?? []
  const allTags = useMemo(() => [...new Set(entries.flatMap((e) => e.tags))].sort(), [entries])
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries.filter(
      (e) => (!tag || e.tags.includes(tag)) && (!q || e.title.toLowerCase().includes(q) || e.body.toLowerCase().includes(q) || e.tags.some((t) => t.includes(q))),
    )
  }, [entries, query, tag])

  if (!state) return null

  const close = () => {
    if (draft) persist(draft)
    setDraft(null)
    window.setTimeout(() => newButton.current?.focus(), 0)
  }

  return (
    <>
      <Typography variant="h1">Journal</Typography>
      <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>Optional. Write freely, or start from a prompt. There is no right length and nobody else will read it.</Typography>
      <Box sx={{ mt: 2 }}>
        <PrivateNote />
      </Box>

      {draft ? (
        <Card sx={{ mt: 3 }} component="section" aria-label="Journal entry">
          <CardContent sx={{ p: { xs: 2.5, md: 3 }, '&:last-child': { pb: { xs: 2.5, md: 3 } } }}>
            <TextField label="Title (optional)" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} fullWidth inputProps={{ maxLength: 120 }} autoComplete="off" />
            <TextField
              label="Your entry"
              value={draft.body}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              fullWidth
              multiline
              minRows={8}
              sx={{ mt: 2.5 }}
              inputRef={bodyField}
              inputProps={{ maxLength: 20000 }}
            />
            <TextField
              label="Tags (optional)"
              helperText="Separate tags with commas, for example: work, sleep"
              value={draft.tags}
              onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
              fullWidth
              sx={{ mt: 2.5 }}
              autoComplete="off"
              inputProps={{ maxLength: 120 }}
            />
            <Typography variant="caption" role="status" sx={{ display: 'block', mt: 1.5, color: 'text.secondary' }}>
              Saved as you write.
            </Typography>
            <Box sx={{ mt: 2, display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <Button onClick={close} variant="contained" size="large">
                Done
              </Button>
              {entries.some((e) => e.id === draft.id) && (
                <Button onClick={() => setToDelete(draft.id)} color="inherit" size="large">
                  Delete entry
                </Button>
              )}
            </Box>
          </CardContent>
        </Card>
      ) : (
        <>
          <Button ref={newButton} onClick={() => startNew()} variant="contained" size="large" startIcon={<Add />} sx={{ mt: 3 }}>
            New entry
          </Button>
          <Typography sx={{ mt: 3, fontWeight: 700 }}>Or start from a prompt</Typography>
          <Box sx={{ mt: 1.5, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {JOURNAL_PROMPTS.map((p) => (
              <Chip key={p.id} label={p.title} component="button" type="button" clickable onClick={() => startNew(p.id)} variant="outlined" sx={{ bgcolor: tokens.surfaceLowest, borderColor: tokens.outline, px: 0.5 }} />
            ))}
          </Box>
        </>
      )}

      <Typography variant="h2" sx={{ mt: 5 }}>
        Your entries
      </Typography>
      {entries.length === 0 ? (
        <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
          None yet. They will be listed here, newest first.
        </Typography>
      ) : (
        <>
          <TextField
            label="Search your entries"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            fullWidth
            size="small"
            sx={{ mt: 2 }}
            type="search"
            autoComplete="off"
            InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
          />
          {allTags.length > 0 && (
            <Box role="group" aria-label="Show entries with a tag" sx={{ mt: 1.5, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {allTags.map((t) => (
                <Chip
                  key={t}
                  size="small"
                  label={t}
                  component="button"
                  type="button"
                  clickable
                  aria-pressed={tag === t}
                  onClick={() => setTag(tag === t ? null : t)}
                  sx={{ bgcolor: tag === t ? tokens.primary : tokens.surfaceHigh, color: tag === t ? '#fff' : 'text.primary', '&:hover': { bgcolor: tag === t ? tokens.primaryContainer : tokens.surface } }}
                />
              ))}
            </Box>
          )}
          <Typography variant="caption" role="status" sx={{ display: 'block', mt: 1.5, color: 'text.secondary' }}>
            {shown.length === entries.length ? `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}` : `${shown.length} of ${entries.length} entries shown`}
          </Typography>
          <Box component="ul" aria-label="Your journal entries" sx={{ listStyle: 'none', p: 0, m: 0, mt: 1, display: 'grid', gap: 1.5 }}>
            {shown.map((e) => (
              <Card component="li" key={e.id} sx={{ borderColor: e.id === draft?.id ? tokens.primary : tokens.outlineVariant }}>
                <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                  <Eyebrow>{whenText(e.updatedAt)}</Eyebrow>
                  <Typography variant="h3" sx={{ mt: 0.5, overflowWrap: 'anywhere' }}>
                    {firstLine(e)}
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary', overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', whiteSpace: 'pre-line' }}>
                    {e.body.trim()}
                  </Typography>
                  {e.tags.length > 0 && (
                    <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>
                      Tags: {e.tags.join(', ')}
                    </Typography>
                  )}
                  <Box sx={{ mt: 1.5, display: 'flex', gap: 1 }}>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => {
                        if (draft) persist(draft)
                        setDraft({ id: e.id, title: e.title, body: e.body, tags: e.tags.join(', ') })
                        window.scrollTo({ top: 0 })
                      }}
                      aria-label={`Open the entry “${firstLine(e)}”`}
                    >
                      Open
                    </Button>
                    <Button size="small" color="inherit" onClick={() => setToDelete(e.id)} aria-label={`Delete the entry “${firstLine(e)}”`}>
                      Delete
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this journal entry?"
        text="It will be removed from this device. There is no copy anywhere else, so it cannot be brought back."
        confirmLabel="Delete"
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) {
            if (draft?.id === toDelete) {
              latest.current = null
              setDraft(null)
            }
            deleteJournalEntry(toDelete)
          }
          setToDelete(null)
        }}
      />
    </>
  )
}
