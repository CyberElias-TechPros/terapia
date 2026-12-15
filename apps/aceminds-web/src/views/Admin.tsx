'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Pagination,
  Paper,
  Radio,
  Select,
  Skeleton,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import ScienceIcon from '@mui/icons-material/Science'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Link } from '../lib/router'
import BankHealth from '../components/BankHealth'
import QuestionPictureEditor from '../components/QuestionPictureEditor'

type Status = 'draft' | 'review' | 'approved' | 'published' | 'archived'
const STATUSES: { value: Status; label: string }[] = [
  { value: 'draft', label: 'Drafts' },
  { value: 'review', label: 'In review' },
  { value: 'approved', label: 'Approved' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
]
const PAGE_SIZE = 20

interface Row {
  id: string
  bank_code: string | null
  stem: string
  explanation: string | null
  difficulty: number | null
  year: number | null
  status: Status
  created_at: string
  topics: { subject_id: string; subjects: { code: string; name: string } | null } | null
  question_sources: { source: string; licence: string; reference: string | null }[] | null
  question_options: { id: string; label: string; content: string; position: number; is_correct: boolean }[] | null
}

interface Draft {
  id: string
  stem: string
  explanation: string
  options: { id: string; label: string; content: string }[]
  correctId: string
}

function SubjectChip({ row }: { row: Row }) {
  const code = row.topics?.subjects?.code ?? '—'
  return <Chip size="small" label={code} sx={{ fontWeight: 700, letterSpacing: 0.5 }} variant="outlined" />
}

export default function Admin() {
  const { profile, loading: authLoading, demoMode } = useAuth()
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [adminCheckFailed, setAdminCheckFailed] = useState(false)
  const [adminAttempt, setAdminAttempt] = useState(0)
  const [tab, setTab] = useState(0)
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState<Row[]>([])
  const [total, setTotal] = useState(0)
  const [counts, setCounts] = useState<Record<Status, number>>({
    draft: 0, review: 0, approved: 0, published: 0, archived: 0,
  })
  const [search, setSearch] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [subjects, setSubjects] = useState<{ id: string; code: string; name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [toast, setToastState] = useState<{ text: string; kind: 'success' | 'error' } | null>(null)
  const setToast = (text: string, kind: 'success' | 'error' = 'success') => setToastState(text ? { text, kind } : null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [savingDraft, setSavingDraft] = useState(false)
  const [draftError, setDraftError] = useState('')
  const [confirmPublish, setConfirmPublish] = useState(false)
  const [opsFailed, setOpsFailed] = useState(false)
  const [reportsFailed, setReportsFailed] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [reportCount, setReportCount] = useState(0)
  const [reports, setReports] = useState<
    { id: string; reason: string; detail: string; created_at: string; question_id: string; questions: { bank_code: string | null; stem: string; status: string } | null }[]
  >([])
  const [ops, setOps] = useState<Record<string, number> | null>(null)

  const status: Status | null = STATUSES[tab]?.value ?? null
  const isReportsTab = tab === STATUSES.length
  const isHealthTab = tab === STATUSES.length + 1
  const isStatsTab = tab === STATUSES.length + 2

  // ---- guard: admin check ----
  useEffect(() => {
    if (!profile || demoMode) {
      if (demoMode) setIsAdmin(false)
      return
    }
    let alive = true
    setAdminCheckFailed(false)
    if (!supabase) {
      setIsAdmin(false)
      return
    }
    supabase.rpc('is_admin').then(
      ({ data, error }) => {
        if (!alive) return
        // A failed check is not the same as "not an admin": say so and offer a retry.
        if (error) setAdminCheckFailed(true)
        else setIsAdmin(Boolean(data))
      },
      () => alive && setAdminCheckFailed(true),
    )
    return () => { alive = false }
  }, [profile, demoMode, adminAttempt])

  // ---- reference data ----
  useEffect(() => {
    if (!isAdmin) return
    supabase?.from('subjects').select('id, code, name').order('code').then(({ data }) => {
      if (data) setSubjects(data)
    })
  }, [isAdmin])

  // ---- reports queue ----
  useEffect(() => {
    if (!isAdmin || !isReportsTab || !supabase) return
    supabase
      .from('question_reports')
      .select('id, reason, detail, created_at, question_id, questions(bank_code, stem, status)')
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data, error }) => {
        setReportsFailed(Boolean(error))
        setReports((data ?? []) as unknown as typeof reports)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, isReportsTab])

  // ---- ops stats ----
  useEffect(() => {
    if (!isAdmin || !isStatsTab || !supabase) return
    const sb = supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const hc = async (table: string, extra?: (q: any) => any) => {
      let q = sb.from(table).select('id', { count: 'exact', head: true })
      if (extra) q = extra(q)
      const { count, error } = await q
      if (error) throw error
      return count ?? 0
    }
    setOpsFailed(false)
    Promise.all([
      hc('profiles'),
      hc('exam_sessions'),
      hc('practice_logs'),
      hc('payment_transactions', (q) => q.eq('status', 'success')),
      hc('subscriptions', (q) => q.eq('status', 'active')),
    ]).then(
      ([users, sessions, answers, payments, subs]) => setOps({ users, sessions, answers, payments, subs }),
      () => setOpsFailed(true),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, isStatsTab])

  async function resolveReport(id: string, archiveQuestion: boolean, dismiss = false) {
    if (!supabase) return
    const row = reports.find((r) => r.id === id)
    // Archive first: if that fails, the report stays open and nothing is lost.
    if (!dismiss && archiveQuestion && row?.question_id) {
      const { error: archiveError } = await supabase.from('questions').update({ status: 'archived' }).eq('id', row.question_id)
      if (archiveError) {
        setToast(`Could not archive the question: ${archiveError.message}`, 'error')
        return
      }
    }
    const { error } = await supabase
      .from('question_reports')
      .update({ status: dismiss ? 'dismissed' : 'resolved', resolved_at: new Date().toISOString() })
      .eq('id', id)
    if (error) {
      setToast(`Could not update the report: ${error.message}`, 'error')
      return
    }
    setReports((rs) => rs.filter((r) => r.id !== id))
    setReportCount((c) => Math.max(0, c - 1))
    setToast(dismiss ? 'Report dismissed' : archiveQuestion ? 'Report resolved · question archived' : 'Report resolved')
  }

  const refreshCounts = useCallback(async () => {
    const sb = supabase
    if (!sb) return
    const entries = await Promise.all(
      STATUSES.map(async ({ value }) => {
        const { count } = await sb
          .from('questions')
          .select('id', { count: 'exact', head: true })
          .eq('status', value)
        return [value, count ?? 0] as const
      }),
    )
    setCounts(Object.fromEntries(entries) as Record<Status, number>)
    const { count: rc } = await sb
      .from('question_reports')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'open')
    setReportCount(rc ?? 0)
  }, [])

  // ---- queue query ----
  const load = useCallback(async () => {
    if (!supabase || !isAdmin || !status) return
    setLoading(true)
    try {
      let topicIds: string[] | null = null
      if (subjectId) {
        const { data: t } = await supabase.from('topics').select('id').eq('subject_id', subjectId)
        topicIds = (t ?? []).map((x) => x.id)
        if (topicIds.length === 0) {
          setRows([]); setTotal(0); setLoading(false); return
        }
      }
      let q = supabase
        .from('questions')
        .select(
          'id, bank_code, stem, explanation, difficulty, year, status, created_at, ' +
          'topics(subject_id, subjects(code, name)), question_sources(source, licence, reference), ' +
          'question_options(id, label, content, position, is_correct)',
          { count: 'exact' },
        )
        .eq('status', status)
      if (topicIds) q = q.in('topic_id', topicIds)
      const term = search.trim()
      if (term) q = q.or(`stem.ilike.%${term.replace(/[%(),]/g, ' ')}%`)
      const { data, count, error } = await q
        .order('created_at', { ascending: false })
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)
      if (error) throw error
      setRows((data ?? []) as unknown as Row[])
      setTotal(count ?? 0)
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'Failed to load questions', 'error')
    } finally {
      setLoading(false)
    }
  }, [isAdmin, status, page, search, subjectId])

  useEffect(() => { refreshCounts() }, [refreshCounts, tab])
  useEffect(() => { load() }, [load])

  // reset page when filters change
  useEffect(() => { setPage(1) }, [status, search, subjectId])

  const setStatus = async (id: string, next: Status) => {
    if (!supabase) return
    setBusyId(id)
    const { error } = await supabase.from('questions').update({ status: next }).eq('id', id)
    setBusyId(null)
    if (error) {
      setToast(error.message, 'error')
      return
    }
    setToast(`Moved to ${next}`)
    await Promise.all([load(), refreshCounts()])
  }

  const publishAllOnPage = async () => {
    if (!supabase) return
    const ids = rows.map((r) => r.id)
    setConfirmPublish(false)
    if (ids.length === 0) return
    setBusyId('bulk')
    const { error } = await supabase.from('questions').update({ status: 'published' }).in('id', ids)
    setBusyId(null)
    if (error) {
      setToast(error.message, 'error')
      return
    }
    setToast(`Published ${ids.length} questions`)
    await Promise.all([load(), refreshCounts()])
  }

  function openEditor(row: Row) {
    const opts = [...(row.question_options ?? [])].sort((a, b) => a.position - b.position)
    setDraftError('')
    setDraft({
      id: row.id,
      stem: row.stem,
      explanation: row.explanation ?? '',
      options: opts.map((o) => ({ id: o.id, label: o.label, content: o.content })),
      correctId: opts.find((o) => o.is_correct)?.id ?? '',
    })
  }

  /**
   * Fix a question in place: wording, options, the marked answer, the explanation.
   * Saved in one database transaction with a version snapshot (migration 0007). On a
   * database without that migration the older step-by-step save is used.
   */
  async function saveDraft() {
    if (!supabase || !draft) return
    const stem = draft.stem.trim()
    if (stem.length < 5) return setDraftError('The question text is too short.')
    if (draft.options.some((o) => !o.content.trim())) return setDraftError('Every option needs text.')
    const original = rows.find((r) => r.id === draft.id)
    const correctLabel = draft.options.find((o) => o.id === draft.correctId)?.label ?? null
    setSavingDraft(true)
    setDraftError('')
    try {
      const { error: rpcError } = await supabase.rpc('admin_save_question', {
        p_question: draft.id,
        p_stem: stem,
        p_explanation: draft.explanation.trim(),
        p_options: draft.options.map((o) => ({ id: o.id, content: o.content.trim() })),
        p_correct_label: correctLabel,
        p_publish: false,
      })
      const rpcMissing =
        rpcError && (rpcError.code === 'PGRST202' || /could not find the function/i.test(rpcError.message))
      if (rpcError && !rpcMissing) throw rpcError

      if (rpcMissing) {
        if (!draft.correctId && draft.options.length >= 2) {
          throw new Error('Mark one option as the correct answer.')
        }
        const { error: qErr } = await supabase
          .from('questions')
          .update({ stem, explanation: draft.explanation.trim() })
          .eq('id', draft.id)
        if (qErr) throw qErr
        for (const o of draft.options) {
          const before = original?.question_options?.find((x) => x.id === o.id)
          if (before && before.content === o.content.trim()) continue
          const { error } = await supabase.from('question_options').update({ content: o.content.trim() }).eq('id', o.id)
          if (error) throw error
        }
        const previous = original?.question_options?.find((x) => x.is_correct)?.id ?? ''
        if (draft.correctId && previous !== draft.correctId) {
          // Mark the new answer before clearing the old one, so the question is never left without a key.
          const { error: onErr } = await supabase.from('question_options').update({ is_correct: true }).eq('id', draft.correctId)
          if (onErr) throw onErr
          const { error: offErr } = await supabase
            .from('question_options')
            .update({ is_correct: false })
            .eq('question_id', draft.id)
            .neq('id', draft.correctId)
          if (offErr) throw offErr
        }
      }
      setDraft(null)
      setToast('Question saved')
      await load()
    } catch (e) {
      setDraftError(e instanceof Error ? e.message : (e as { message?: string })?.message ?? 'Could not save the question.')
    } finally {
      setSavingDraft(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  if (adminCheckFailed) {
    return (
      <Container maxWidth="md" sx={{ py: 10, textAlign: 'center' }} role="alert">
        <Typography variant="h4" component="h1" className="font-display" fontWeight={700}>We couldn&apos;t check your access</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          The server did not answer. Check your connection and try again.
        </Typography>
        <Button variant="contained" sx={{ mt: 3 }} onClick={() => setAdminAttempt((n) => n + 1)}>Try again</Button>
      </Container>
    )
  }

  if (authLoading || isAdmin === null) {
    return (
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Skeleton variant="rounded" height={120} />
        <Skeleton variant="rounded" height={400} sx={{ mt: 2 }} />
      </Container>
    )
  }

  if (!isAdmin) {
    return (
      <Container maxWidth="md" sx={{ py: 10, textAlign: 'center' }}>
        <Typography variant="h4" component="h1" className="font-display" fontWeight={700}>Admins only</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          This page is for question reviewers. {demoMode ? 'Demo mode has no question bank to review.' : 'Your account does not have that role.'}
        </Typography>
        <Button component={Link} to="/dashboard" variant="contained" sx={{ mt: 3 }}>Back to dashboard</Button>
      </Container>
    )
  }

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between">
        <Box>
          <Typography variant="h4" component="h1" className="font-display" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ScienceIcon color="secondary" /> Question review
          </Typography>
          <Typography variant="body2" color="text.secondary">
            The whole bank is live. Fix what students report, and work through <b>Bank health</b> to add missing
            answers, guides and explanations.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Chip label={`${counts.draft} drafts`} color="warning" variant="outlined" />
          <Chip label={`${counts.published} live`} color="success" variant="outlined" />
        </Stack>
      </Stack>

      <Paper sx={{ mt: 3, borderRadius: 3, overflow: 'hidden' }}>
        <Tabs
          value={tab}
          onChange={(_e, v) => { setTab(v); setExpanded(null) }}
          variant="scrollable"
          allowScrollButtonsMobile
          sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
        >
          {STATUSES.map((s) => (
            <Tab key={s.value} label={`${s.label} · ${counts[s.value]}`} />
          ))}
          <Tab label={`Reports · ${reportCount}`} />
          <Tab label="Bank health" />
          <Tab label="Stats" />
        </Tabs>

        {isHealthTab && <BankHealth subjects={subjects} onToast={setToast} onChanged={() => void refreshCounts()} />}

        {isReportsTab && (
          <Box sx={{ p: 2 }}>
            {reportsFailed && (
              <Alert severity="error" sx={{ mb: 2 }}>Could not load the reports. Switch tabs and come back to retry.</Alert>
            )}
            {reportCount > reports.length && reports.length > 0 && (
              <Alert severity="info" sx={{ mb: 2 }}>
                Showing the newest {reports.length} of {reportCount} open reports. Clear these to see the rest.
              </Alert>
            )}
            {reports.length === 0 ? (
              <Box sx={{ p: 5, textAlign: 'center' }}>
                <Typography color="text.secondary">{reportsFailed ? 'Nothing to show.' : "No open reports — students haven't flagged anything. 🎉"}</Typography>
              </Box>
            ) : (
              reports.map((r) => (
                <Paper key={r.id} variant="outlined" sx={{ p: 2, mb: 1.5, borderRadius: 2 }}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                    <Chip size="small" color="warning" label={r.reason.replace('_', ' ')} sx={{ fontWeight: 700 }} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={600} sx={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {r.questions?.stem ?? 'Question'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {r.questions?.bank_code ?? '—'} · {new Date(r.created_at).toLocaleString()}
                        {r.detail ? ` · "${r.detail}"` : ''}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1}>
                      <Button size="small" variant="outlined" color="inherit" onClick={() => resolveReport(r.id, false, true)}>
                        Dismiss
                      </Button>
                      <Button size="small" variant="outlined" onClick={() => resolveReport(r.id, false)}>
                        Resolve
                      </Button>
                      <Button size="small" variant="contained" color="error" onClick={() => resolveReport(r.id, true)}>
                        Archive question
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              ))
            )}
          </Box>
        )}

        {isStatsTab && (
          <Box sx={{ p: 3 }}>
            {opsFailed ? (
              <Alert severity="error">Could not load the numbers. Switch tabs and come back to retry.</Alert>
            ) : !ops ? (
              <Skeleton variant="rounded" height={160} />
            ) : (
              <Grid container spacing={2}>
                {[
                  { label: 'Students', value: ops.users, tint: '#eff6ff', ink: '#1d4ed8' },
                  { label: 'Questions live', value: counts.published, tint: '#ecfdf5', ink: '#047857' },
                  { label: 'Questions in bank', value: Object.values(counts).reduce((a, b) => a + b, 0), tint: '#fffbeb', ink: '#b45309' },
                  { label: 'Mock sessions', value: ops.sessions, tint: '#f5f3ff', ink: '#6d28d9' },
                  { label: 'Practice answers', value: ops.answers, tint: '#fdf2f8', ink: '#be185d' },
                  { label: 'Open reports', value: reportCount, tint: '#fef2f2', ink: '#b91c1c' },
                  { label: 'Active subscriptions', value: ops.subs, tint: '#ecfeff', ink: '#0e7490' },
                  { label: 'Successful payments', value: ops.payments, tint: '#f0fdf4', ink: '#15803d' },
                ].map((s) => (
                  <Grid item xs={6} md={3} key={s.label}>
                    <Box sx={{ bgcolor: s.tint, borderRadius: 3, p: 2.5 }}>
                      <Typography className="font-display" fontSize={34} fontWeight={800} color={s.ink} lineHeight={1}>
                        {s.value.toLocaleString()}
                      </Typography>
                      <Typography variant="caption" fontWeight={700} color={s.ink}>{s.label}</Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
        )}

        {status !== null && (
        <>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ p: 2 }}>
          <TextField
            size="small"
            placeholder="Search stems…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flex: 1 }}
          />
          <Select
            size="small"
            value={subjectId}
            displayEmpty
            onChange={(e) => setSubjectId(e.target.value)}
            sx={{ minWidth: 190 }}
          >
            <MenuItem value="">All subjects</MenuItem>
            {subjects.map((s) => (
              <MenuItem key={s.id} value={s.id}>{s.code} — {s.name}</MenuItem>
            ))}
          </Select>
          {status === 'approved' && (
            <Button
              variant="contained"
              color="success"
              disabled={rows.length === 0 || busyId === 'bulk'}
              onClick={() => setConfirmPublish(true)}
            >
              Publish this page ({rows.length})
            </Button>
          )}
        </Stack>

        {loading ? (
          <Box sx={{ p: 2 }}>
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={72} sx={{ mb: 1 }} />)}
          </Box>
        ) : rows.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography color="text.secondary">Nothing in this lane. 🎉</Typography>
          </Box>
        ) : (
          <Box>
            {rows.map((row) => {
              const open = expanded === row.id
              const opts = [...(row.question_options ?? [])].sort((a, b) => a.position - b.position)
              const src = row.question_sources?.[0]
              return (
                <Box key={row.id} sx={{ borderBottom: 1, borderColor: 'divider', px: 2, py: 1.5 }}>
                  <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <SubjectChip row={row} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        variant="body2"
                        onClick={() => setExpanded(open ? null : row.id)}
                        sx={{ cursor: 'pointer', display: '-webkit-box', WebkitLineClamp: open ? undefined : 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontWeight: 500 }}
                      >
                        {row.stem}
                      </Typography>
                      <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap', gap: 0.5 }}>
                        {row.bank_code && <Chip size="small" label={row.bank_code} variant="outlined" sx={{ height: 20 }} />}
                        {row.year != null && <Chip size="small" label={row.year} variant="outlined" sx={{ height: 20 }} />}
                        {src && (
                          <Tooltip title={`${src.licence}${src.reference ? ` · ${src.reference}` : ''}`}>
                            <Chip size="small" label={src.source} variant="outlined" color="info" sx={{ height: 20 }} />
                          </Tooltip>
                        )}
                      </Stack>
                    </Box>
                    <Stack direction="row" spacing={0.5}>
                      {status !== 'review' && (
                        <Tooltip title="Send to review">
                          <IconButton size="small" disabled={busyId === row.id} onClick={() => setStatus(row.id, 'review')}>
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {status !== 'approved' && (
                        <Tooltip title="Approve">
                          <IconButton size="small" disabled={busyId === row.id} onClick={() => setStatus(row.id, 'approved')}>
                            <ScienceIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {status !== 'published' && (
                        <Tooltip title="Publish">
                          <IconButton size="small" color="success" disabled={busyId === row.id} onClick={() => setStatus(row.id, 'published')}>
                            <CheckCircleOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {status !== 'archived' && (
                        <Tooltip title="Archive">
                          <IconButton size="small" disabled={busyId === row.id} onClick={() => setStatus(row.id, 'archived')}>
                            <ArchiveOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </Stack>

                  {open && (
                    <Box sx={{ mt: 1.5, pl: 0.5 }}>
                      {opts.map((o) => (
                        <Typography
                          key={o.label}
                          variant="body2"
                          sx={{
                            px: 1.5, py: 0.75, mb: 0.5, borderRadius: 1.5,
                            bgcolor: o.is_correct ? 'rgba(16,185,129,.12)' : 'rgba(148,163,184,.08)',
                            border: '1px solid',
                            borderColor: o.is_correct ? 'rgba(16,185,129,.4)' : 'transparent',
                            display: 'flex', gap: 1.5,
                          }}
                        >
                          <b>{o.label}</b>
                          <span>{o.content}</span>
                          {o.is_correct && <span style={{ marginLeft: 'auto', opacity: 0.8 }}>✓</span>}
                        </Typography>
                      ))}
                      {row.explanation && (
                        <Alert severity="info" variant="outlined" sx={{ mt: 1 }}>
                          <Typography variant="body2"><b>Explanation:</b> {row.explanation}</Typography>
                        </Alert>
                      )}
                      <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1 }}>
                        <Button size="small" variant="contained" disabled={busyId === row.id} onClick={() => openEditor(row)}>
                          Edit question
                        </Button>
                        {(['review', 'approved', 'published', 'archived'] as Status[])
                          .filter((s) => s !== status)
                          .map((s) => (
                            <Button
                              key={s}
                              size="small"
                              variant="outlined"
                              disabled={busyId === row.id}
                              onClick={() => setStatus(row.id, s)}
                            >
                              Move to {STATUSES.find((x) => x.value === s)?.label}
                            </Button>
                          ))}
                      </Stack>
                    </Box>
                  )}
                </Box>
              )
            })}
          </Box>
        )}

        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 2 }}>
          <Typography variant="caption" color="text.secondary">
            {total} question{total === 1 ? '' : 's'} · page {page} of {totalPages}
          </Typography>
          <Pagination count={totalPages} page={page} onChange={(_e, v) => setPage(v)} color="primary" size="small" />
        </Stack>
        </>
        )}
      </Paper>

      <Dialog open={confirmPublish} onClose={() => setConfirmPublish(false)}>
        <DialogTitle className="font-display" sx={{ fontWeight: 700 }}>Publish {rows.length} questions?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Every question on this page goes live to students straight away. Questions with an answer marked go into
            practice and mocks; the rest go into theory practice, where students mark themselves.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ pb: 2.5, px: 3 }}>
          <Button onClick={() => setConfirmPublish(false)}>Cancel</Button>
          <Button variant="contained" color="success" onClick={() => void publishAllOnPage()}>Publish</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(draft)} onClose={() => !savingDraft && setDraft(null)} fullWidth maxWidth="md">
        <DialogTitle className="font-display" sx={{ fontWeight: 700 }}>Edit question</DialogTitle>
        {draft && (
          <DialogContent sx={{ display: 'grid', gap: 2, pt: '8px !important' }}>
            <TextField
              label="Question"
              value={draft.stem}
              onChange={(e) => setDraft({ ...draft, stem: e.target.value })}
              multiline
              minRows={3}
              fullWidth
            />
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                {draft.options.length >= 2
                  ? 'Options — select the correct answer'
                  : 'Theory question — the explanation below is its marking guide'}
              </Typography>
              {draft.options.length >= 2 && !draft.correctId && (
                <Alert severity="warning" sx={{ mt: 1 }}>
                  No answer is marked. Until one is, students get this question in theory practice, unscored.
                </Alert>
              )}
              {draft.options.map((o) => (
                <Stack key={o.id} direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
                  <FormControlLabel
                    sx={{ mr: 0 }}
                    control={
                      <Radio
                        checked={draft.correctId === o.id}
                        onChange={() => setDraft({ ...draft, correctId: o.id })}
                        inputProps={{ 'aria-label': `Option ${o.label} is correct` }}
                      />
                    }
                    label={<b>{o.label}</b>}
                  />
                  <TextField
                    size="small"
                    value={o.content}
                    onChange={(e) =>
                      setDraft({ ...draft, options: draft.options.map((x) => (x.id === o.id ? { ...x, content: e.target.value } : x)) })
                    }
                    fullWidth
                    inputProps={{ 'aria-label': `Option ${o.label} text` }}
                  />
                </Stack>
              ))}
            </Box>
            <TextField
              label={draft.options.length >= 2 ? 'Explanation' : 'Marking guide / model answer'}
              value={draft.explanation}
              onChange={(e) => setDraft({ ...draft, explanation: e.target.value })}
              multiline
              minRows={2}
              fullWidth
            />
            <QuestionPictureEditor questionId={draft.id} />
            <Typography variant="caption" color="text.secondary">
              Changes apply to future practice and mocks. Mocks already started keep the wording they began with, and
              past results are not re-marked.
            </Typography>
            {draftError && <Alert severity="error" role="alert">{draftError}</Alert>}
          </DialogContent>
        )}
        <DialogActions sx={{ pb: 2.5, px: 3 }}>
          <Button onClick={() => setDraft(null)} disabled={savingDraft}>Cancel</Button>
          <Button variant="contained" onClick={() => void saveDraft()} disabled={savingDraft}>
            {savingDraft ? 'Saving…' : 'Save changes'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={Boolean(toast)} autoHideDuration={toast?.kind === 'error' ? 7000 : 2600} onClose={() => setToast('')}>
        <Alert severity={toast?.kind ?? 'success'} variant="filled" onClose={() => setToast('')}>{toast?.text}</Alert>
      </Snackbar>
    </Container>
  )
}
