'use client'

import { useRef, useState } from 'react'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import { planHasContent, readExportFile, restoreFromFile, type AppState, type RestoreSummary } from '../lib/store'

const MAX_FILE_BYTES = 10 * 1024 * 1024
const DATE = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function describe(d: Pick<AppState, 'thoughtRecords' | 'moods' | 'journal' | 'steps' | 'problems' | 'plan'>): string {
  const parts = [
    plural(d.thoughtRecords.length, 'thought record', 'thought records'),
    plural(d.moods.length, 'mood check-in', 'mood check-ins'),
    plural(d.journal.length, 'journal entry', 'journal entries'),
    plural(d.steps.length, 'small step', 'small steps'),
    plural(d.problems.length, 'problem record', 'problem records'),
  ]
  if (planHasContent(d.plan)) parts.push('a plan for harder days')
  return parts.join(', ')
}

function added(s: RestoreSummary): string {
  const parts: string[] = []
  if (s.thoughtRecords) parts.push(plural(s.thoughtRecords, 'thought record', 'thought records'))
  if (s.moods) parts.push(plural(s.moods, 'mood check-in', 'mood check-ins'))
  if (s.journal) parts.push(plural(s.journal, 'journal entry', 'journal entries'))
  if (s.steps) parts.push(plural(s.steps, 'small step', 'small steps'))
  if (s.problems) parts.push(plural(s.problems, 'problem record', 'problem records'))
  if (s.plan) parts.push('your plan for harder days')
  if (s.lessons) parts.push(plural(s.lessons, 'lesson marked as read', 'lessons marked as read'))
  return parts.length ? `Added from the file: ${parts.join(', ')}.` : 'Everything in that file was already on this device. Nothing was changed.'
}

/**
 * Settings → Restore from a file. Reads a file made by "Download my data" on this device and
 * adds its notes to what is here. The file is read by the browser; it is not uploaded.
 */
export function RestoreFromFile() {
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<{ data: AppState; exportedAt: string | null } | null>(null)
  const [problem, setProblem] = useState('')
  const [result, setResult] = useState('')

  const chosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Let the same file be chosen again after a mistake.
    e.target.value = ''
    setProblem('')
    setResult('')
    if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      setProblem('That file is too large to be a Terapia file. Choose the file that “Download my data” gave you.')
      return
    }
    let contents = ''
    try {
      contents = await file.text()
    } catch {
      setProblem('That file could not be read. Nothing was changed.')
      return
    }
    const read = readExportFile(contents)
    if (!read.ok) {
      setProblem('That is not a Terapia file. Choose the file that “Download my data” gave you. Nothing was changed.')
      return
    }
    setPending({ data: read.data, exportedAt: read.exportedAt })
  }

  const confirm = () => {
    if (!pending) return
    setResult(added(restoreFromFile(pending.data)))
    setPending(null)
  }

  return (
    <>
      <Typography sx={{ mt: 3 }}>
        To bring back notes from a file you downloaded earlier, or to move them from another phone, choose the file here. It is read on this device and is not sent anywhere.
      </Typography>
      <input ref={input} type="file" accept="application/json,.json" onChange={chosen} hidden aria-label="Choose a Terapia file to restore" data-testid="restore-file" />
      <Button onClick={() => input.current?.click()} variant="outlined" size="large" startIcon={<UploadFileOutlined />} sx={{ mt: 2 }}>
        Restore from a file
      </Button>
      {problem && (
        <Alert severity="info" role="alert" sx={{ mt: 2 }}>
          {problem}
        </Alert>
      )}
      {result && (
        <Alert severity="success" role="status" sx={{ mt: 2 }}>
          {result}
        </Alert>
      )}

      <Dialog open={pending !== null} onClose={() => setPending(null)} aria-labelledby="restore-title" maxWidth="xs" fullWidth>
        <DialogTitle id="restore-title" sx={{ fontFamily: 'var(--font-heading), Georgia, serif', fontWeight: 600 }}>
          Add these notes to this device?
        </DialogTitle>
        <DialogContent>
          {pending && (
            <>
              <Typography>
                The file{pending.exportedAt ? ` was made on ${DATE.format(new Date(pending.exportedAt))} and` : ''} holds {describe(pending.data)}.
              </Typography>
              <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary' }}>
                Nothing already on this device will be removed. Where a note is in both places, the one changed most recently is kept.
              </Typography>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
          <Button onClick={() => setPending(null)} variant="outlined">
            Cancel
          </Button>
          <Button onClick={confirm} variant="contained" autoFocus>
            Add them
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
