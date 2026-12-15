'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Box, Button, Card, CardContent, Typography } from '@mui/material'
import Add from '@mui/icons-material/Add'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Eyebrow, PrivateNote, whenText } from '../components/bits'
import { mono, tokens } from '../theme'
import { deleteThoughtRecord, useAppState, type ThoughtRecord } from '../lib/store'

const snippet = (text: string, fallback: string) => {
  const t = text.trim().replace(/\s+/g, ' ')
  if (!t) return fallback
  return t.length > 140 ? `${t.slice(0, 137)}…` : t
}

function RecordCard({ record, onDelete }: { record: ThoughtRecord; onDelete: () => void }) {
  const draft = record.status === 'draft'
  const rated = record.emotionIntensity !== null && record.reRating !== null
  return (
    <Card component="li" sx={{ listStyle: 'none' }}>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
          <Eyebrow>{draft ? 'Paused' : 'Finished'}</Eyebrow>
          <Typography component="span" variant="caption" color="text.secondary">
            {whenText(record.updatedAt)}
          </Typography>
        </Box>
        <Typography sx={{ mt: 1, fontWeight: 700, overflowWrap: 'anywhere' }}>{snippet(record.thoughts || record.situation, 'Nothing written yet')}</Typography>
        {!draft && rated && (
          <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
            Feeling before{' '}
            <Box component="span" sx={{ fontFamily: mono, color: 'text.primary' }}>
              {record.emotionIntensity}
            </Box>
            , after{' '}
            <Box component="span" sx={{ fontFamily: mono, color: 'text.primary' }}>
              {record.reRating}
            </Box>{' '}
            (out of 10)
          </Typography>
        )}
        <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button component={Link} href={`/thought-records/write?id=${record.id}`} variant={draft ? 'contained' : 'outlined'} size="small">
            {draft ? 'Continue' : 'Open'}
          </Button>
          <Button onClick={onDelete} size="small" color="inherit" aria-label={`Delete this ${draft ? 'paused' : 'finished'} thought record`}>
            Delete
          </Button>
        </Box>
      </CardContent>
    </Card>
  )
}

export default function ThoughtRecords() {
  const state = useAppState()
  const [toDelete, setToDelete] = useState<string | null>(null)
  if (!state) return null
  const records = [...state.thoughtRecords].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  return (
    <>
      <Typography variant="h1">Thought records</Typography>
      <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>
        A thought record takes one upsetting thought and looks at it fairly: what happened, what you thought, how it felt, the evidence on both sides, and a more balanced way to see it.
      </Typography>
      <Box sx={{ mt: 2 }}>
        <PrivateNote />
      </Box>
      <Button component={Link} href="/thought-records/write" variant="contained" size="large" startIcon={<Add />} sx={{ mt: 3 }}>
        Start a thought record
      </Button>

      {records.length === 0 ? (
        <Box sx={{ mt: 4, p: 3, borderRadius: '16px', bgcolor: tokens.surfaceLow }}>
          <Typography sx={{ fontWeight: 700 }}>Nothing here yet</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Your thought records will be listed here. You can stop part of the way through one and it will wait for you.
          </Typography>
        </Box>
      ) : (
        <Box component="ul" aria-label="Your thought records" sx={{ p: 0, m: 0, mt: 4, display: 'grid', gap: 1.5 }}>
          {records.map((r) => (
            <RecordCard key={r.id} record={r} onDelete={() => setToDelete(r.id)} />
          ))}
        </Box>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this thought record?"
        text="It will be removed from this device. There is no copy anywhere else, so it cannot be brought back."
        confirmLabel="Delete"
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteThoughtRecord(toDelete)
          setToDelete(null)
        }}
      />
    </>
  )
}
