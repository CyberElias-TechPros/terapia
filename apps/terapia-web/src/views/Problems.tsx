'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Box, Button, Card, CardContent, Link as MuiLink, Typography } from '@mui/material'
import Add from '@mui/icons-material/Add'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Eyebrow, PrivateNote, whenText } from '../components/bits'
import { tokens } from '../theme'
import { deleteProblem, useAppState, type ProblemRecord } from '../lib/store'

const snippet = (text: string, fallback: string) => {
  const t = text.trim().replace(/\s+/g, ' ')
  if (!t) return fallback
  return t.length > 140 ? `${t.slice(0, 137)}…` : t
}

function ProblemCard({ record, onDelete }: { record: ProblemRecord; onDelete: () => void }) {
  const draft = record.status === 'draft'
  const chosen = record.options.find((o) => o.id === record.chosenOptionId)
  return (
    <Card component="li" sx={{ listStyle: 'none' }}>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
          <Eyebrow>{draft ? 'Paused' : 'Finished'}</Eyebrow>
          <Typography component="span" variant="caption" color="text.secondary">
            {whenText(record.updatedAt)}
          </Typography>
        </Box>
        <Typography sx={{ mt: 1, fontWeight: 700, overflowWrap: 'anywhere' }}>{snippet(record.problem, 'No problem written yet')}</Typography>
        {chosen && chosen.text.trim() && (
          <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary', overflowWrap: 'anywhere' }}>
            Trying: {snippet(chosen.text, '')}
          </Typography>
        )}
        <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button component={Link} href={`/problems/write?id=${record.id}`} variant={draft ? 'contained' : 'outlined'} size="small">
            {draft ? 'Continue' : 'Open'}
          </Button>
          <Button onClick={onDelete} size="small" color="inherit" aria-label={`Delete this ${draft ? 'paused' : 'finished'} problem record`}>
            Delete
          </Button>
        </Box>
      </CardContent>
    </Card>
  )
}

export default function Problems() {
  const state = useAppState()
  const [toDelete, setToDelete] = useState<string | null>(null)
  if (!state) return null
  const records = [...state.problems].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  return (
    <>
      <Typography variant="h1">Problem solving</Typography>
      <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>
        For worries that point at something real: money, a deadline, a difficult conversation. You name the problem, list what you could do, choose one thing to try and decide the first small
        step.{' '}
        <MuiLink component={Link} href="/learn/problem-solving">
          Read the lesson
        </MuiLink>
      </Typography>
      <Box sx={{ mt: 2 }}>
        <PrivateNote />
      </Box>
      <Button component={Link} href="/problems/write" variant="contained" size="large" startIcon={<Add />} sx={{ mt: 3 }}>
        Work through a problem
      </Button>

      {records.length === 0 ? (
        <Box sx={{ mt: 4, p: 3, borderRadius: '16px', bgcolor: tokens.surfaceLow }}>
          <Typography sx={{ fontWeight: 700 }}>Nothing here yet</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            The problems you work through will be listed here. You can stop part of the way through one and it will wait for you.
          </Typography>
        </Box>
      ) : (
        <Box component="ul" aria-label="Your problem records" sx={{ p: 0, m: 0, mt: 4, display: 'grid', gap: 1.5 }}>
          {records.map((r) => (
            <ProblemCard key={r.id} record={r} onDelete={() => setToDelete(r.id)} />
          ))}
        </Box>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this problem record?"
        text="It will be removed from this device. There is no copy anywhere else, so it cannot be brought back. A small step made from it stays on your list."
        confirmLabel="Delete"
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteProblem(toDelete)
          setToDelete(null)
        }}
      />
    </>
  )
}
