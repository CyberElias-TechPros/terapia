'use client'

import { useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, Card, CardContent, IconButton, TextField, Typography } from '@mui/material'
import DeleteOutline from '@mui/icons-material/DeleteOutline'
import { ChipPicker, Eyebrow, PrivateNote, Scale, whenText } from '../components/bits'
import { mono, tokens } from '../theme'
import { FEELINGS } from '../lib/content'
import { addMood, deleteMood, useAppState } from '../lib/store'
import { queryParam } from '../lib/url'

export default function Mood() {
  const state = useAppState()
  const [feeling, setFeeling] = useState<string[]>([])
  const [other, setOther] = useState('')
  const [intensity, setIntensity] = useState(5)
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState(false)
  const [needFeeling, setNeedFeeling] = useState(false)
  const status = useRef<HTMLDivElement>(null)

  // "How are you feeling?" on Today links here with the feeling already chosen.
  useEffect(() => {
    const f = queryParam('feeling')
    if (!f) return
    if (FEELINGS.includes(f)) setFeeling([f])
    else setOther(f.slice(0, 30))
  }, [])

  if (!state) return null

  // A plain count of the words the person has used lately. It is their own record, shown
  // back to them: no average, no chart of "better" and "worse", and never a diagnosis.
  const since = Date.now() - 30 * 24 * 60 * 60 * 1000
  const recent = state.moods.filter((m) => new Date(m.occurredAt).getTime() >= since)
  const counts = new Map<string, { word: string; times: number }>()
  for (const m of recent) {
    const key = m.emotion.trim().toLowerCase()
    if (!key) continue
    const found = counts.get(key)
    if (found) found.times += 1
    else counts.set(key, { word: m.emotion.trim(), times: 1 })
  }
  const named = [...counts.values()].sort((a, b) => b.times - a.times || a.word.localeCompare(b.word)).slice(0, 5)

  const save = () => {
    const emotion = (feeling[0] ?? other).trim()
    if (!emotion) {
      setNeedFeeling(true)
      return
    }
    addMood({ emotion, intensity, note })
    setFeeling([])
    setOther('')
    setIntensity(5)
    setNote('')
    setNeedFeeling(false)
    setSaved(true)
    window.setTimeout(() => status.current?.focus(), 0)
  }

  return (
    <>
      <Typography variant="h1">Mood check-in</Typography>
      <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>
        Optional. A few seconds to name how you feel. Over time it can show you your own patterns. It is a note to yourself and never a diagnosis.
      </Typography>
      <Box sx={{ mt: 2 }}>
        <PrivateNote />
      </Box>

      <Card sx={{ mt: 3 }}>
        <CardContent sx={{ p: { xs: 2.5, md: 3 }, '&:last-child': { pb: { xs: 2.5, md: 3 } } }}>
          <Typography variant="h2" sx={{ fontSize: '1.25rem', mb: 2 }}>
            How are you feeling right now?
          </Typography>
          <ChipPicker
            label="Feeling"
            options={FEELINGS}
            value={feeling}
            onChange={(v) => {
              setFeeling(v)
              if (v.length) setOther('')
              setNeedFeeling(false)
              setSaved(false)
            }}
          />
          <TextField
            label="Your own word (optional)"
            value={other}
            onChange={(e) => {
              setOther(e.target.value)
              if (e.target.value) setFeeling([])
              setNeedFeeling(false)
              setSaved(false)
            }}
            fullWidth
            sx={{ mt: 2.5 }}
            inputProps={{ maxLength: 30 }}
            autoComplete="off"
          />
          {needFeeling && (
            <Alert severity="info" role="alert" sx={{ mt: 2 }}>
              Choose a feeling, or type your own word, to save a check-in.
            </Alert>
          )}
          <Box sx={{ mt: 3.5 }}>
            <Scale label="How strong is it?" value={intensity} onChange={setIntensity} />
          </Box>
          <TextField
            label="Note (optional)"
            helperText="What is going on, in a few words."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            fullWidth
            multiline
            minRows={2}
            sx={{ mt: 3.5 }}
            inputProps={{ maxLength: 500 }}
          />
          <Button onClick={save} variant="contained" size="large" sx={{ mt: 3, width: { xs: '100%', sm: 'auto' } }}>
            Save check-in
          </Button>
          <Box ref={status} tabIndex={-1} role="status" sx={{ outline: 'none' }}>
            {saved && (
              <Alert severity="success" sx={{ mt: 2 }}>
                Saved. Thank you for checking in with yourself.
              </Alert>
            )}
          </Box>
        </CardContent>
      </Card>

      <Typography variant="h2" sx={{ mt: 5 }}>
        Your check-ins
      </Typography>
      {state.moods.length === 0 ? (
        <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
          None yet. They will be listed here, newest first.
        </Typography>
      ) : (
        <>
          <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
            Your own reflections, newest first. They are not a measurement of your health.
          </Typography>
          {recent.length >= 3 && (
            <Box component="section" aria-labelledby="named-most" sx={{ mt: 2, p: 2.5, borderRadius: '16px', bgcolor: tokens.surfaceLow }}>
              <Typography variant="h3" id="named-most">
                Feelings you named in the last 30 days
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                From {recent.length} check-ins. A pattern you notice here is yours to make sense of; it is not a result.
              </Typography>
              <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 1.5, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {named.map((n) => (
                  <Box component="li" key={n.word} sx={{ px: 1.5, py: 0.5, borderRadius: 9999, bgcolor: tokens.surfaceLowest, border: `1px solid ${tokens.outlineVariant}` }}>
                    <Typography component="span" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                      {n.word}
                    </Typography>{' '}
                    <Typography component="span" variant="body2" sx={{ color: 'text.secondary' }}>
                      {n.times === 1 ? 'once' : `${n.times} times`}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          )}
          <Box component="ul" aria-label="Your check-ins" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2, display: 'grid', gap: 1 }}>
            {state.moods.map((m) => (
              <Box component="li" key={m.id} sx={{ border: `1px solid ${tokens.outlineVariant}`, borderRadius: '16px', bgcolor: tokens.surfaceLowest, p: 2, display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Eyebrow>{whenText(m.occurredAt)}</Eyebrow>
                  <Typography sx={{ fontWeight: 700, mt: 0.25, overflowWrap: 'anywhere' }}>
                    {m.emotion}{' '}
                    <Box component="span" sx={{ fontFamily: mono, fontWeight: 500, color: 'text.secondary', whiteSpace: 'nowrap' }}>
                      {m.intensity} / 10
                    </Box>
                  </Typography>
                  <Box aria-hidden sx={{ mt: 1, height: 6, borderRadius: 9999, bgcolor: tokens.surfaceHigh, maxWidth: 240 }}>
                    <Box sx={{ width: `${m.intensity * 10}%`, height: '100%', borderRadius: 9999, bgcolor: tokens.primaryContainer }} />
                  </Box>
                  {m.note && (
                    <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                      {m.note}
                    </Typography>
                  )}
                </Box>
                <IconButton onClick={() => deleteMood(m.id)} aria-label={`Delete the check-in from ${whenText(m.occurredAt)}`} sx={{ width: 44, height: 44, color: 'text.secondary' }}>
                  <DeleteOutline />
                </IconButton>
              </Box>
            ))}
          </Box>
        </>
      )}
    </>
  )
}
