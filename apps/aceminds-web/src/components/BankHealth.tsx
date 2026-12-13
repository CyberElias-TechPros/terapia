'use client'

// Admin → Bank health. The whole bank is live, so some questions still need work:
// an answer key, a marking guide, an explanation, or their text. These are the work lists.
// Needs migration 0007 (admin_bank_summary / admin_question_queue / admin_set_answer_key /
// admin_save_question).
import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  MenuItem,
  Pagination,
  Paper,
  Select,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { supabase } from '../lib/supabase'

type Kind = 'needs_key' | 'no_guide' | 'no_explanation' | 'no_text'

const QUEUES: { kind: Kind; label: string; help: string }[] = [
  {
    kind: 'needs_key',
    label: 'Needs an answer',
    help: 'Objective questions with no answer on file. Students see them in theory practice, unscored. Tap the right option and the question joins practice and mocks at once.',
  },
  {
    kind: 'no_guide',
    label: 'Needs a marking guide',
    help: 'Theory questions with nothing to check an answer against. Write a short model answer.',
  },
  {
    kind: 'no_explanation',
    label: 'Needs an explanation',
    help: 'Objective questions that are marked correctly but explain nothing. Add one or two sentences on why the answer is right.',
  },
  {
    kind: 'no_text',
    label: 'No question text',
    help: 'Nothing to show a student, so these are the only questions not live. Write the question, or archive it from the Drafts tab.',
  },
]

interface Summary {
  total: number
  live: number
  live_objective: number
  live_theory: number
  not_live: number
  archived: number
  needs_key: number
  no_guide: number
  no_explanation: number
  no_text: number
}

interface QueueRow {
  id: string
  bank_code: string | null
  subject_code: string
  topic_name: string
  status: string
  stem: string
  explanation: string | null
  options: { id: string; label: string; content: string; is_correct: boolean }[]
  total: number
}

const PAGE = 10

interface Props {
  subjects: { id: string; code: string; name: string }[]
  onToast: (text: string, kind?: 'success' | 'error') => void
  onChanged: () => void
}

export default function BankHealth({ subjects, onToast, onChanged }: Props) {
  const [summary, setSummary] = useState<Summary | null>(null)
  const [missing, setMissing] = useState(false)
  const [kind, setKind] = useState<Kind>('needs_key')
  const [subject, setSubject] = useState('')
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState<QueueRow[] | null>(null)
  const [total, setTotal] = useState(0)
  const [busy, setBusy] = useState<string | null>(null)
  const [text, setText] = useState<Record<string, string>>({})
  const [failed, setFailed] = useState('')

  const loadSummary = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.rpc('admin_bank_summary')
    if (error) {
      // PGRST202 = the function does not exist yet (migration 0007 not applied).
      if (error.code === 'PGRST202' || /could not find the function/i.test(error.message)) setMissing(true)
      else setFailed(error.message)
      return
    }
    setMissing(false)
    setSummary(data as Summary)
  }, [])

  const loadQueue = useCallback(async () => {
    if (!supabase) return
    setRows(null)
    setFailed('')
    const { data, error } = await supabase.rpc('admin_question_queue', {
      p_kind: kind,
      p_subject: subject || null,
      p_limit: PAGE,
      p_offset: (page - 1) * PAGE,
    })
    if (error) {
      if (error.code === 'PGRST202' || /could not find the function/i.test(error.message)) setMissing(true)
      else setFailed(error.message)
      setRows([])
      return
    }
    const list = (data ?? []) as QueueRow[]
    setRows(list)
    setTotal(list.length ? Number(list[0].total) : 0)
  }, [kind, subject, page])

  useEffect(() => {
    void loadSummary()
  }, [loadSummary])
  useEffect(() => {
    void loadQueue()
  }, [loadQueue])
  useEffect(() => {
    setPage(1)
  }, [kind, subject])

  async function after(message: string) {
    onToast(message)
    onChanged()
    await Promise.all([loadSummary(), loadQueue()])
  }

  async function setKey(row: QueueRow, label: string) {
    if (!supabase || busy) return
    setBusy(row.id)
    const { error } = await supabase.rpc('admin_set_answer_key', { p_question: row.id, p_label: label })
    setBusy(null)
    if (error) return onToast(error.message, 'error')
    await after(`Answer ${label} saved · question is now objective`)
  }

  async function saveText(row: QueueRow) {
    if (!supabase || busy) return
    const value = (text[row.id] ?? '').trim()
    if (!value) return
    setBusy(row.id)
    const { error } = await supabase.rpc('admin_save_question', {
      p_question: row.id,
      p_stem: kind === 'no_text' ? value : row.stem,
      p_explanation: kind === 'no_text' ? (row.explanation ?? '') : value,
      p_options: [],
      p_correct_label: null,
      // Writing the missing text is what makes a no-text question usable: put it live.
      p_publish: kind === 'no_text',
    })
    setBusy(null)
    if (error) return onToast(error.message, 'error')
    setText((t) => {
      const next = { ...t }
      delete next[row.id]
      return next
    })
    await after(kind === 'no_text' ? 'Question saved and live' : 'Saved')
  }

  if (missing) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="info">
          Bank health needs the database update in <b>supabase/aceminds/ops/go-live.sql</b>. Run it in the Supabase SQL
          Editor, then reload this page.
        </Alert>
      </Box>
    )
  }

  const queue = QUEUES.find((q) => q.kind === kind) ?? QUEUES[0]
  const pages = Math.max(1, Math.ceil(total / PAGE))

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      {!summary ? (
        <Skeleton variant="rounded" height={96} />
      ) : (
        <Grid container spacing={1.5}>
          {[
            { label: 'In the bank', value: summary.total, tint: '#fffbeb', ink: '#b45309' },
            { label: 'Live — objective', value: summary.live_objective, tint: '#ecfdf5', ink: '#047857' },
            { label: 'Live — theory', value: summary.live_theory, tint: '#eff6ff', ink: '#1d4ed8' },
            { label: 'Not live', value: summary.not_live, tint: '#fef2f2', ink: '#b91c1c' },
            { label: 'Archived', value: summary.archived, tint: '#f1f5f9', ink: '#334155' },
          ].map((s) => (
            <Grid item xs={6} sm={4} md={2.4} key={s.label}>
              <Box sx={{ bgcolor: s.tint, borderRadius: 3, p: 2 }}>
                <Typography className="font-display" fontSize={28} fontWeight={800} color={s.ink} lineHeight={1}>
                  {Number(s.value).toLocaleString()}
                </Typography>
                <Typography variant="caption" fontWeight={700} color={s.ink}>
                  {s.label}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      )}

      <Stack direction="row" spacing={1} sx={{ mt: 3, flexWrap: 'wrap', rowGap: 1 }} role="tablist" aria-label="Fix queues">
        {QUEUES.map((q) => (
          <Chip
            key={q.kind}
            role="tab"
            aria-selected={kind === q.kind}
            clickable
            onClick={() => setKind(q.kind)}
            color={kind === q.kind ? 'primary' : 'default'}
            variant={kind === q.kind ? 'filled' : 'outlined'}
            label={`${q.label}${summary ? ` · ${Number(summary[q.kind]).toLocaleString()}` : ''}`}
            sx={{ fontWeight: 700 }}
          />
        ))}
      </Stack>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} sx={{ mt: 1.5, mb: 2 }}>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
          {queue.help}
        </Typography>
        <Select
          size="small"
          value={subject}
          displayEmpty
          onChange={(e) => setSubject(e.target.value)}
          sx={{ minWidth: 190 }}
          inputProps={{ 'aria-label': 'Subject' }}
        >
          <MenuItem value="">All subjects</MenuItem>
          {subjects.map((s) => (
            <MenuItem key={s.id} value={s.code}>
              {s.code} — {s.name}
            </MenuItem>
          ))}
        </Select>
      </Stack>

      {failed && (
        <Alert severity="error" role="alert" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={() => void loadQueue()}>Retry</Button>}>
          Could not load this list: {failed}
        </Alert>
      )}

      {rows === null ? (
        <Skeleton variant="rounded" height={220} />
      ) : rows.length === 0 && !failed ? (
        <Box sx={{ p: 5, textAlign: 'center' }}>
          <Typography color="text.secondary">Nothing in this list{subject ? ` for ${subject}` : ''}. 🎉</Typography>
        </Box>
      ) : (
        rows.map((row) => (
          <Paper key={row.id} variant="outlined" sx={{ p: 2, mb: 1.5, borderRadius: 2, opacity: busy === row.id ? 0.6 : 1 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1, flexWrap: 'wrap', rowGap: 0.5 }}>
              <Chip size="small" variant="outlined" label={row.subject_code} sx={{ fontWeight: 700 }} />
              <Typography variant="caption" color="text.secondary">
                {row.topic_name} · {row.bank_code ?? '—'} · {row.status}
              </Typography>
            </Stack>
            {kind !== 'no_text' && (
              <Typography fontWeight={600} sx={{ whiteSpace: 'pre-wrap', mb: 1.5 }}>
                {row.stem}
              </Typography>
            )}

            {kind === 'needs_key' && (
              <Box sx={{ display: 'grid', gap: 1 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  Tap the correct option
                </Typography>
                {row.options.map((o) => (
                  <Button
                    key={o.id}
                    variant="outlined"
                    color="inherit"
                    disabled={busy !== null}
                    onClick={() => void setKey(row, o.label)}
                    sx={{ justifyContent: 'flex-start', textAlign: 'left', textTransform: 'none', gap: 1.5 }}
                    aria-label={`Option ${o.label} is the answer: ${o.content}`}
                  >
                    <b>{o.label}</b>
                    <span>{o.content}</span>
                  </Button>
                ))}
                {row.explanation && (
                  <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
                    Notes on file: {row.explanation}
                  </Typography>
                )}
              </Box>
            )}

            {kind === 'no_explanation' && (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                Answer:{' '}
                {row.options
                  .filter((o) => o.is_correct)
                  .map((o) => `${o.label}. ${o.content}`)
                  .join(' / ')}
              </Typography>
            )}

            {kind !== 'needs_key' && (
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'flex-start' }}>
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label={kind === 'no_text' ? 'Question text' : kind === 'no_guide' ? 'Marking guide / model answer' : 'Explanation'}
                  value={text[row.id] ?? ''}
                  onChange={(e) => setText((t) => ({ ...t, [row.id]: e.target.value }))}
                />
                <Button
                  variant="contained"
                  disabled={busy !== null || !(text[row.id] ?? '').trim()}
                  onClick={() => void saveText(row)}
                  sx={{ flexShrink: 0 }}
                >
                  {kind === 'no_text' ? 'Save & publish' : 'Save'}
                </Button>
              </Stack>
            )}
          </Paper>
        ))
      )}

      {total > PAGE && (
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1 }}>
          <Typography variant="caption" color="text.secondary">
            {total.toLocaleString()} in this list
          </Typography>
          <Pagination count={pages} page={Math.min(page, pages)} onChange={(_e, v) => setPage(v)} color="primary" size="small" />
        </Stack>
      )}
    </Box>
  )
}
