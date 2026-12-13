'use client'

// Admin → Bank health. The whole bank is live, so some questions still need work:
// an answer key, a marking guide, an explanation, or their text. These are the work lists.
// Needs migration 0007 (admin_bank_summary / admin_question_queue / admin_set_answer_key /
// admin_save_question). Migration 0009 adds suggested answers, answers in bulk from a
// spreadsheet (admin_set_answer_keys) and options for a question that has none
// (admin_set_options); without it those extras simply do not show.
import { useCallback, useEffect, useRef, useState } from 'react'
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
  /** Migration 0009: an answer the data points at. Shown, never applied by itself. */
  hint_label?: string | null
  hint_reason?: string | null
}

interface BulkResult {
  applied: number
  unchanged: number
  skipped: { bank_code: string; reason: string }[]
}

const LETTERS = ['A', 'B', 'C', 'D', 'E']
const missingFunction = (e: { code?: string; message: string }) =>
  e.code === 'PGRST202' || /could not find the function/i.test(e.message)

/** One CSV cell: quoted when it holds a comma, a quote or a line break. */
function csvCell(value: string): string {
  const text = value.replace(/\r\n?/g, '\n')
  // A cell starting with = + - @ is run as a formula by spreadsheet apps; a leading
  // apostrophe makes it plain text.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** A small CSV reader: commas, quoted cells, doubled quotes, line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const out: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const src = text.replace(/^\uFEFF/, '')
  // Excel saves "CSV" with semicolons in many locales; use whichever the heading row uses.
  const heading = src.split(/\r?\n/, 1)[0] ?? ''
  const count = (ch: string) => heading.split(ch).length - 1
  const delimiter = count(';') > count(',') ? ';' : count('\t') > count(',') ? '\t' : ','
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === delimiter) {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(cell)
      cell = ''
      if (row.some((c) => c.trim())) out.push(row)
      row = []
    } else cell += ch
  }
  row.push(cell)
  if (row.some((c) => c.trim())) out.push(row)
  return out
}

/** Rows of { bank_code, label } from a sheet that has a code column and an answer column. */
export function answersFromCsv(text: string): { keys: { bank_code: string; label: string }[]; problem: string | null } {
  const rows = parseCsv(text)
  if (rows.length < 2) return { keys: [], problem: 'The file has no rows under its heading.' }
  const head = rows[0].map((h) => h.trim().toLowerCase().replace(/[\s-]+/g, '_'))
  const codeAt = head.findIndex((h) => h === 'bank_code' || h === 'code')
  const answerAt = head.findIndex((h) => h === 'answer' || h === 'label' || h === 'correct')
  if (codeAt === -1 || answerAt === -1) {
    return { keys: [], problem: 'The first row must name a "bank_code" column and an "answer" column.' }
  }
  const keys: { bank_code: string; label: string }[] = []
  for (const r of rows.slice(1)) {
    const code = (r[codeAt] ?? '').trim()
    // "b", "B.", "(B)" and "Option B" are all B.
    const label = (r[answerAt] ?? '').trim().replace(/^option\s*/i, '').replace(/[().\s]/g, '').toUpperCase()
    if (code && label) keys.push({ bank_code: code, label })
  }
  if (keys.length === 0) return { keys: [], problem: 'No row has both a code and an answer filled in.' }
  return { keys, problem: null }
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
  const [working, setWorking] = useState('')
  const [bulk, setBulk] = useState<BulkResult | null>(null)
  const [adding, setAdding] = useState<string | null>(null)
  const [newOptions, setNewOptions] = useState<string[]>(['', '', '', ''])
  const [newAnswer, setNewAnswer] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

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

  /** The whole list (not just this page) as a spreadsheet, with an empty "answer" column. */
  async function download() {
    if (!supabase || working) return
    setWorking('Preparing the file…')
    const lines = [['bank_code', 'subject', 'topic', 'question', ...LETTERS, 'suggested', 'answer'].join(',')]
    try {
      for (let offset = 0; offset < 5000; offset += 100) {
        const { data, error } = await supabase.rpc('admin_question_queue', {
          p_kind: kind,
          p_subject: subject || null,
          p_limit: 100,
          p_offset: offset,
        })
        if (error) throw new Error(error.message)
        const list = (data ?? []) as QueueRow[]
        for (const r of list) {
          const byLabel = new Map(r.options.map((o) => [o.label.toUpperCase(), o.content]))
          lines.push(
            [r.bank_code ?? '', r.subject_code, r.topic_name, r.stem, ...LETTERS.map((l) => byLabel.get(l) ?? ''), r.hint_label ?? '', '']
              .map((c) => csvCell(String(c)))
              .join(','),
          )
        }
        if (list.length < 100) break
        setWorking(`Preparing the file… ${lines.length - 1} questions`)
      }
      // The BOM makes Excel read the file as UTF-8 (₦, accents, Arabic).
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `aceminds-${kind.replace(/_/g, '-')}${subject ? `-${subject.toLowerCase()}` : ''}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      onToast(`Downloaded ${lines.length - 1} questions`)
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Could not prepare the file', 'error')
    }
    setWorking('')
  }

  /** Answers filled into that spreadsheet, set in one go. */
  async function upload(file: File) {
    if (!supabase || working) return
    setBulk(null)
    const { keys, problem } = answersFromCsv(await file.text())
    if (problem) return onToast(problem, 'error')
    const total: BulkResult = { applied: 0, unchanged: 0, skipped: [] }
    try {
      for (let at = 0; at < keys.length; at += 500) {
        setWorking(`Saving answers… ${Math.min(at + 500, keys.length)} of ${keys.length}`)
        const { data, error } = await supabase.rpc('admin_set_answer_keys', { p_keys: keys.slice(at, at + 500) })
        if (error) {
          throw new Error(
            missingFunction(error) ? 'Answers in bulk need the latest ops/go-live.sql. Run it, then try again.' : error.message,
          )
        }
        const part = data as BulkResult
        total.applied += part.applied
        total.unchanged += part.unchanged
        total.skipped.push(...(part.skipped ?? []))
      }
      setBulk(total)
      await after(`${total.applied} answer${total.applied === 1 ? '' : 's'} saved`)
    } catch (e) {
      // Chunks already saved stay saved; show them alongside the error.
      if (total.applied) setBulk(total)
      onToast(e instanceof Error ? e.message : 'Could not save the answers', 'error')
    }
    setWorking('')
  }

  /** Turn a question that has no options into an objective one. */
  async function saveOptions(row: QueueRow) {
    if (!supabase || busy) return
    const filled = newOptions.map((o) => o.trim()).filter(Boolean)
    if (filled.length < 2) return onToast('Give at least two options.', 'error')
    // The answer is chosen by letter among the boxes; empty boxes are dropped before saving.
    const answerText = newAnswer ? newOptions[LETTERS.indexOf(newAnswer)]?.trim() : ''
    if (newAnswer && !answerText) return onToast(`Option ${newAnswer} is empty.`, 'error')
    setBusy(row.id)
    const { error } = await supabase.rpc('admin_set_options', {
      p_question: row.id,
      p_options: filled,
      p_correct: answerText ? filled.indexOf(answerText) + 1 : null,
    })
    setBusy(null)
    if (error) {
      return onToast(
        missingFunction(error) ? 'Adding options needs the latest ops/go-live.sql. Run it, then try again.' : error.message,
        'error',
      )
    }
    setAdding(null)
    setNewOptions(['', '', '', ''])
    setNewAnswer('')
    await after(answerText ? 'Options and answer saved · question is now objective' : 'Options saved · it now needs an answer')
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

      {/* Work through a long list in a spreadsheet instead of one tap at a time. */}
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1 }}>
        <Button size="small" variant="outlined" disabled={Boolean(working) || total === 0} onClick={() => void download()}>
          Download this list (CSV)
        </Button>
        {kind === 'needs_key' && (
          <>
            <Button size="small" variant="outlined" disabled={Boolean(working)} onClick={() => fileInput.current?.click()}>
              Upload answers (CSV)
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept=".csv,text/csv,text/plain"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void upload(file)
              }}
            />
            <Typography variant="caption" color="text.secondary">
              Fill the “answer” column with A–E, save as CSV, upload. Rows left empty are skipped.
            </Typography>
          </>
        )}
        {working && (
          <Typography variant="caption" color="text.secondary" role="status">
            {working}
          </Typography>
        )}
      </Stack>

      {bulk && (
        <Alert severity={bulk.skipped.length ? 'warning' : 'success'} sx={{ mb: 2 }} onClose={() => setBulk(null)}>
          <b>{bulk.applied.toLocaleString()}</b> answer{bulk.applied === 1 ? '' : 's'} saved
          {bulk.unchanged ? ` · ${bulk.unchanged.toLocaleString()} already had that answer` : ''}
          {bulk.skipped.length ? ` · ${bulk.skipped.length.toLocaleString()} skipped:` : '.'}
          {bulk.skipped.length > 0 && (
            <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.5 }}>
              {bulk.skipped.slice(0, 15).map((r, i) => (
                <li key={`${r.bank_code}-${i}`}>
                  <code>{r.bank_code || '(no code)'}</code> — {r.reason}
                </li>
              ))}
              {bulk.skipped.length > 15 && <li>…and {bulk.skipped.length - 15} more</li>}
            </Box>
          )}
        </Alert>
      )}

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
                {row.options.map((o) => {
                  const suggested = Boolean(row.hint_label) && row.hint_label === o.label
                  return (
                    <Button
                      key={o.id}
                      variant="outlined"
                      color={suggested ? 'primary' : 'inherit'}
                      disabled={busy !== null}
                      onClick={() => void setKey(row, o.label)}
                      sx={{
                        justifyContent: 'flex-start',
                        textAlign: 'left',
                        textTransform: 'none',
                        gap: 1.5,
                        ...(suggested ? { borderWidth: 2, bgcolor: '#eff6ff' } : {}),
                      }}
                      aria-label={`Option ${o.label} is the answer: ${o.content}${suggested ? ' (suggested)' : ''}`}
                    >
                      <b>{o.label}</b>
                      <span style={{ flex: 1 }}>{o.content}</span>
                      {suggested && <Chip size="small" color="primary" label="Suggested" sx={{ fontWeight: 700 }} />}
                    </Button>
                  )
                })}
                {row.hint_label && row.hint_reason && (
                  <Typography variant="caption" color="primary.main" fontWeight={600}>
                    Suggested {row.hint_label}: {row.hint_reason.charAt(0).toLowerCase() + row.hint_reason.slice(1)}. Check it before you tap.
                  </Typography>
                )}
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

            {kind === 'no_guide' && row.options.length < 2 && (
              <Box sx={{ mb: 1.5 }}>
                {adding !== row.id ? (
                  <Button
                    size="small"
                    onClick={() => {
                      setAdding(row.id)
                      setNewOptions(['', '', '', ''])
                      setNewAnswer('')
                    }}
                  >
                    This is an objective question — add its options
                  </Button>
                ) : (
                  <Box sx={{ display: 'grid', gap: 1, p: 1.5, bgcolor: 'grey.50', borderRadius: 2 }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>
                      Options (two to five). Leave the answer empty if you do not know it yet.
                    </Typography>
                    {newOptions.map((value, i) => (
                      <TextField
                        key={LETTERS[i]}
                        size="small"
                        label={`Option ${LETTERS[i]}`}
                        value={value}
                        onChange={(e) => setNewOptions((list) => list.map((x, j) => (j === i ? e.target.value : x)))}
                      />
                    ))}
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap', rowGap: 1 }}>
                      {newOptions.length < 5 && (
                        <Button size="small" onClick={() => setNewOptions((list) => [...list, ''])}>
                          Add option E
                        </Button>
                      )}
                      <Select
                        size="small"
                        displayEmpty
                        value={newAnswer}
                        onChange={(e) => setNewAnswer(e.target.value)}
                        inputProps={{ 'aria-label': 'Correct option' }}
                        sx={{ minWidth: 170 }}
                      >
                        <MenuItem value="">Answer not known</MenuItem>
                        {newOptions.map((_v, i) => (
                          <MenuItem key={LETTERS[i]} value={LETTERS[i]}>
                            Answer: {LETTERS[i]}
                          </MenuItem>
                        ))}
                      </Select>
                      <Box sx={{ flex: 1 }} />
                      <Button size="small" color="inherit" onClick={() => setAdding(null)}>
                        Cancel
                      </Button>
                      <Button size="small" variant="contained" disabled={busy !== null} onClick={() => void saveOptions(row)}>
                        Save options
                      </Button>
                    </Stack>
                  </Box>
                )}
              </Box>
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
