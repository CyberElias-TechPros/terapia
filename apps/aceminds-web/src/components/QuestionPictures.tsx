'use client'

// Pictures that belong to a question: a diagram, a graph, a labelled drawing.
//
// Shown under the question text, sized to fit a phone, each one a button that opens a
// larger view. The description (`alt`) is read out by a screen reader and shown if the
// file does not load, so a learner on a poor connection still knows what was meant.
import { useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, Typography } from '@mui/material'
import type { QuestionPicture } from '../lib/cbt'

export default function QuestionPictures({
  pictures,
  compact = false,
}: {
  pictures?: QuestionPicture[] | null
  /** Smaller pictures, for review lists. */
  compact?: boolean
}) {
  const [open, setOpen] = useState<QuestionPicture | null>(null)
  const [failed, setFailed] = useState<Record<string, number>>({})
  if (!pictures || pictures.length === 0) return null

  return (
    <Box sx={{ display: 'grid', gap: 1.5, my: 2 }} data-testid="question-pictures">
      {pictures.map((p, i) => {
        const label = p.alt || `Picture ${i + 1} for this question`
        const tries = failed[p.url] ?? 0
        if (tries >= 2) {
          return (
            <Box
              key={p.url}
              role="alert"
              sx={{ p: 2, borderRadius: 2, border: '1px dashed', borderColor: 'divider', bgcolor: 'action.hover' }}
            >
              <Typography variant="body2" fontWeight={700}>
                The picture for this question did not load.
              </Typography>
              {p.alt && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  It shows: {p.alt}
                </Typography>
              )}
              <Button size="small" sx={{ mt: 1 }} onClick={() => setFailed((f) => ({ ...f, [p.url]: 0 }))}>
                Try again
              </Button>
            </Box>
          )
        }
        return (
          <Box
            key={p.url}
            component="button"
            type="button"
            onClick={() => setOpen(p)}
            aria-label={`${label}. Open a larger view`}
            sx={{
              p: 1,
              m: 0,
              width: '100%',
              display: 'grid',
              placeItems: 'center',
              cursor: 'zoom-in',
              bgcolor: '#fff',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              '&:focus-visible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 2 },
            }}
          >
            <Box
              component="img"
              // A second try gets a fresh address, so a half-loaded file is not reused.
              src={tries ? `${p.url}${p.url.includes('?') ? '&' : '?'}retry=${tries}` : p.url}
              alt={label}
              loading="eager"
              decoding="async"
              onError={() => setFailed((f) => ({ ...f, [p.url]: (f[p.url] ?? 0) + 1 }))}
              sx={{ display: 'block', maxWidth: '100%', maxHeight: compact ? 180 : 320, height: 'auto', objectFit: 'contain' }}
            />
          </Box>
        )
      })}

      <Dialog open={Boolean(open)} onClose={() => setOpen(null)} maxWidth="lg" fullWidth PaperProps={{ 'aria-label': 'Picture, larger view' }}>
        <DialogContent sx={{ p: 1, bgcolor: '#fff', display: 'grid', placeItems: 'center', overflow: 'auto' }}>
          {open && (
            <Box
              component="img"
              src={open.url}
              alt={open.alt || 'Picture for this question'}
              sx={{ display: 'block', maxWidth: '100%', height: 'auto' }}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(null)} autoFocus>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
