'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Box, Button, FormControlLabel, IconButton, LinearProgress, Link as MuiLink, Radio, RadioGroup, TextField, Typography } from '@mui/material'
import ArrowBack from '@mui/icons-material/ArrowBack'
import ArrowForward from '@mui/icons-material/ArrowForward'
import Add from '@mui/icons-material/Add'
import DeleteOutline from '@mui/icons-material/DeleteOutline'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PrivateNote } from '../components/bits'
import { mono, tokens } from '../theme'
import { MAX_OPTIONS, blankProblem, deleteProblem, finishProblem, getState, newId, problemHasContent, saveProblem, type ProblemOption, type ProblemRecord } from '../lib/store'
import { queryParam } from '../lib/url'

/**
 * Problem solving in the six steps the lesson "Solving a problem step by step" teaches:
 * name it, list options without judging, weigh the best ones, choose one, decide the first
 * small step, and afterwards look at what happened. Step 5 is the summary, where "what
 * happened" is written later. Every step can be left empty.
 */
const STEPS = [
  { title: 'What is the problem?', next: 'Next: what you could do' },
  { title: 'What could you do?', next: 'Next: weigh them up' },
  { title: 'What is good and what is hard about each?', next: 'Next: choose one' },
  { title: 'Which one will you try?', next: 'Next: the first step' },
  { title: 'What is your first small step?', next: 'See the summary' },
]
const SUMMARY = STEPS.length

function SummaryRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={{ py: 2, borderTop: `1px solid ${tokens.outlineVariant}` }}>
      <Typography component="dt" variant="caption" sx={{ color: 'text.secondary', display: 'block', fontWeight: 700 }}>
        {label}
      </Typography>
      <Box component="dd" sx={{ m: 0, mt: 0.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: '1.0625rem', lineHeight: 1.65 }}>
        {children}
      </Box>
    </Box>
  )
}

export default function ProblemFlow() {
  const router = useRouter()
  const [record, setRecord] = useState<ProblemRecord | null>(null)
  const [step, setStep] = useState(0)
  const [asking, setAsking] = useState(false)
  const latest = useRef<ProblemRecord | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const firstPaint = useRef(true)
  const closed = useRef(false)
  const focusOption = useRef<string | null>(null)

  // Open the record named in the address, or start a new one.
  useEffect(() => {
    const id = queryParam('id')
    const found = id ? getState().problems.find((r) => r.id === id) : undefined
    const start = found ?? { ...blankProblem(), options: [{ id: newId(), text: '', good: '', hard: '' }] }
    if (!found) window.history.replaceState(null, '', `?id=${start.id}`)
    latest.current = start
    setRecord(start)
    setStep(found ? (found.status === 'complete' ? SUMMARY : Math.min(found.step, SUMMARY)) : 0)
  }, [])

  // Save a moment after the person stops typing, and again when they leave the page.
  useEffect(() => {
    if (!record || closed.current) return
    latest.current = record
    const timer = window.setTimeout(() => {
      if (latest.current) saveProblem(record)
    }, 400)
    return () => window.clearTimeout(timer)
  }, [record])
  useEffect(
    () => () => {
      if (latest.current) saveProblem(latest.current)
    },
    [],
  )

  // Each step is a new screen: bring it to the top and tell a screen reader.
  useEffect(() => {
    if (firstPaint.current) {
      firstPaint.current = false
      return
    }
    heading.current?.focus()
    window.scrollTo({ top: 0 })
  }, [step])

  // A newly added option takes the cursor.
  useEffect(() => {
    if (!focusOption.current) return
    document.getElementById(`option-${focusOption.current}`)?.focus()
    focusOption.current = null
  })

  const patch = useCallback((change: Partial<ProblemRecord>) => setRecord((r) => (r ? { ...r, ...change } : r)), [])
  const patchOption = useCallback(
    (id: string, change: Partial<ProblemOption>) => setRecord((r) => (r ? { ...r, options: r.options.map((o) => (o.id === id ? { ...o, ...change } : o)) } : r)),
    [],
  )

  if (!record) return null

  const written = record.options.filter((o) => o.text.trim())
  const chosen = written.find((o) => o.id === record.chosenOptionId) ?? null
  const onSummary = step === SUMMARY
  const finished = record.status === 'complete'
  const empty = !problemHasContent(record)

  const go = (to: number) => {
    patch({ step: to })
    setStep(to)
  }

  const leave = (to: string) => {
    if (latest.current) saveProblem({ ...latest.current, step: Math.min(step, SUMMARY) })
    closed.current = true
    latest.current = null
    router.push(to)
  }

  const finish = () => {
    finishProblem({ ...record, options: written.length ? written : record.options })
    closed.current = true
    latest.current = null
    router.push('/problems')
  }

  const remove = () => {
    deleteProblem(record.id)
    closed.current = true
    latest.current = null
    router.push('/problems')
  }

  const addOption = () => {
    if (record.options.length >= MAX_OPTIONS) return
    const id = newId()
    focusOption.current = id
    patch({ options: [...record.options, { id, text: '', good: '', hard: '' }] })
  }

  const removeOption = (id: string) => {
    patch({ options: record.options.filter((o) => o.id !== id), chosenOptionId: record.chosenOptionId === id ? null : record.chosenOptionId })
  }

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
        <Button onClick={() => leave('/problems')} startIcon={<ArrowBack />} size="small" color="inherit" sx={{ ml: -1.5 }}>
          {finished ? 'All problem records' : 'Save and exit'}
        </Button>
        <Typography component="p" sx={{ fontFamily: mono, fontSize: '0.8125rem', color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {onSummary ? 'Problem solving · Summary' : `Problem solving · Step ${step + 1} of ${STEPS.length}`}
        </Typography>
      </Box>
      {!onSummary && (
        <LinearProgress variant="determinate" value={((step + 1) / STEPS.length) * 100} aria-label={`Step ${step + 1} of ${STEPS.length}`} sx={{ mt: 1.5, height: 6, borderRadius: 9999, bgcolor: tokens.surfaceHigh }} />
      )}

      <Box sx={{ mt: 3 }}>
        <PrivateNote />
      </Box>

      <Typography variant="h1" sx={{ mt: 2, outline: 'none' }} ref={heading} tabIndex={-1}>
        {onSummary ? 'Your problem, step by step' : STEPS[step].title}
      </Typography>

      {step === 0 && (
        <>
          <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>Name it in one plain sentence. If there are several problems, choose one for now.</Typography>
          <TextField
            label="The problem, in one sentence"
            helperText="For example: I am ₦40,000 short for rent due on the 30th."
            value={record.problem}
            onChange={(e) => patch({ problem: e.target.value })}
            multiline
            minRows={3}
            fullWidth
            sx={{ mt: 3 }}
            inputProps={{ maxLength: 500, autoCapitalize: 'sentences' }}
          />
        </>
      )}

      {step === 1 && (
        <>
          <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>List everything you can think of, and judge later. Include the odd ones.</Typography>
          <Box component="ul" aria-label="Your options" sx={{ listStyle: 'none', p: 0, m: 0, mt: 3, display: 'grid', gap: 1.5 }}>
            {record.options.map((o, i) => (
              <Box component="li" key={o.id} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                <TextField
                  id={`option-${o.id}`}
                  label={`Option ${i + 1}`}
                  value={o.text}
                  onChange={(e) => patchOption(o.id, { text: e.target.value })}
                  fullWidth
                  inputProps={{ maxLength: 300, autoCapitalize: 'sentences' }}
                  autoComplete="off"
                />
                {record.options.length > 1 && (
                  <IconButton onClick={() => removeOption(o.id)} aria-label={`Remove option ${i + 1}`} sx={{ width: 48, height: 48, mt: 0.5, color: 'text.secondary' }}>
                    <DeleteOutline />
                  </IconButton>
                )}
              </Box>
            ))}
          </Box>
          {record.options.length < MAX_OPTIONS && (
            <Button onClick={addOption} startIcon={<Add />} variant="outlined" sx={{ mt: 2 }}>
              Add another option
            </Button>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>You only need to do this for the two or three that look best. Leave the rest empty.</Typography>
          {written.length === 0 ? (
            <Typography sx={{ mt: 3 }}>
              No options are written yet.{' '}
              <MuiLink component="button" type="button" onClick={() => go(1)} sx={{ font: 'inherit', verticalAlign: 'baseline' }}>
                Go back and add some
              </MuiLink>
              , or carry on.
            </Typography>
          ) : (
            written.map((o) => (
              <Box key={o.id} component="section" aria-labelledby={`weigh-${o.id}`} sx={{ mt: 3, p: 2.5, borderRadius: '16px', border: `1px solid ${tokens.outlineVariant}`, bgcolor: tokens.surfaceLowest }}>
                <Typography variant="h3" component="h2" id={`weigh-${o.id}`} sx={{ overflowWrap: 'anywhere' }}>
                  {o.text}
                </Typography>
                <TextField
                  label="What is good about it"
                  value={o.good}
                  onChange={(e) => patchOption(o.id, { good: e.target.value })}
                  fullWidth
                  multiline
                  minRows={2}
                  sx={{ mt: 2 }}
                  inputProps={{ maxLength: 500 }}
                />
                <TextField
                  label="What is hard about it"
                  value={o.hard}
                  onChange={(e) => patchOption(o.id, { hard: e.target.value })}
                  fullWidth
                  multiline
                  minRows={2}
                  sx={{ mt: 2 }}
                  inputProps={{ maxLength: 500 }}
                />
              </Box>
            ))
          )}
        </>
      )}

      {step === 3 && (
        <>
          <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>Choose one to try. It does not have to be perfect, and you can change your mind later.</Typography>
          {written.length === 0 ? (
            <Typography sx={{ mt: 3 }}>
              No options are written yet.{' '}
              <MuiLink component="button" type="button" onClick={() => go(1)} sx={{ font: 'inherit', verticalAlign: 'baseline' }}>
                Go back and add some
              </MuiLink>
              , or carry on.
            </Typography>
          ) : (
            <RadioGroup aria-label="The option I will try" value={chosen?.id ?? ''} onChange={(e) => patch({ chosenOptionId: e.target.value })} sx={{ mt: 2, gap: 1 }}>
              {written.map((o) => (
                <FormControlLabel
                  key={o.id}
                  value={o.id}
                  control={<Radio />}
                  label={<Typography sx={{ overflowWrap: 'anywhere' }}>{o.text}</Typography>}
                  sx={{ m: 0, p: 1, pr: 2, borderRadius: '12px', border: `1px solid ${chosen?.id === o.id ? tokens.primary : tokens.outlineVariant}`, bgcolor: tokens.surfaceLowest, alignItems: 'flex-start', '& .MuiFormControlLabel-label': { pt: 1 } }}
                />
              ))}
            </RadioGroup>
          )}
          <Box sx={{ mt: 3, p: 2.5, borderRadius: '16px', bgcolor: tokens.surfaceLow }}>
            <Typography variant="body2">
              Some problems cannot be solved by you alone, or at all. If this is one of them, the aim changes from fixing the problem to looking after yourself while it lasts, and to asking for
              support. Your{' '}
              <MuiLink component="button" type="button" onClick={() => leave('/plan')} sx={{ font: 'inherit', verticalAlign: 'baseline' }}>
                plan for harder days
              </MuiLink>{' '}
              is one place to write down who you can turn to.
            </Typography>
          </Box>
        </>
      )}

      {step === 4 && (
        <>
          {chosen && (
            <Box sx={{ mt: 2, p: 2, borderRadius: '12px', bgcolor: tokens.surfaceLow, borderLeft: `4px solid ${tokens.outlineVariant}` }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                The option you chose
              </Typography>
              <Typography sx={{ overflowWrap: 'anywhere' }}>{chosen.text}</Typography>
            </Box>
          )}
          <Typography sx={{ mt: 2, color: 'text.secondary' }}>Make it small and exact. When you finish, it is added to your small steps so that you can look back on it.</Typography>
          <TextField
            label="My first step"
            helperText="For example: call the landlord and ask for two weeks."
            value={record.firstStep}
            onChange={(e) => patch({ firstStep: e.target.value })}
            fullWidth
            sx={{ mt: 3 }}
            inputProps={{ maxLength: 300, autoCapitalize: 'sentences' }}
            autoComplete="off"
          />
          <TextField
            label="When I will take it (optional)"
            helperText="For example: tomorrow at 10 in the morning."
            value={record.firstStepWhen}
            onChange={(e) => patch({ firstStepWhen: e.target.value })}
            fullWidth
            sx={{ mt: 2.5 }}
            inputProps={{ maxLength: 200, autoCapitalize: 'sentences' }}
            autoComplete="off"
          />
        </>
      )}

      {onSummary && (
        <>
          <Box component="dl" sx={{ mt: 3, mb: 0, borderBottom: `1px solid ${tokens.outlineVariant}` }}>
            <SummaryRow label="The problem">{record.problem.trim() || 'Not written'}</SummaryRow>
            <SummaryRow label="What I could do">
              {written.length === 0 ? (
                'Nothing listed'
              ) : (
                <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'grid', gap: 1 }}>
                  {written.map((o) => (
                    <li key={o.id}>
                      {o.text}
                      {(o.good.trim() || o.hard.trim()) && (
                        <Typography variant="body2" component="div" sx={{ color: 'text.secondary', whiteSpace: 'pre-wrap' }}>
                          {o.good.trim() && <>Good: {o.good.trim()}</>}
                          {o.good.trim() && o.hard.trim() && <br />}
                          {o.hard.trim() && <>Hard: {o.hard.trim()}</>}
                        </Typography>
                      )}
                    </li>
                  ))}
                </Box>
              )}
            </SummaryRow>
            <SummaryRow label="The one I will try">{chosen?.text ?? 'Not chosen'}</SummaryRow>
            <SummaryRow label="My first step">
              {record.firstStep.trim() || 'Not written'}
              {record.firstStep.trim() && record.firstStepWhen.trim() ? `\n${record.firstStepWhen.trim()}` : ''}
            </SummaryRow>
          </Box>

          {finished && (
            <>
              <Typography variant="h2" sx={{ mt: 4 }}>
                Afterwards: what happened?
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
                Come back to this when you have tried it. Then keep going, adjust, or try another option.
              </Typography>
              <TextField
                label="What happened"
                value={record.outcome}
                onChange={(e) => patch({ outcome: e.target.value })}
                fullWidth
                multiline
                minRows={3}
                sx={{ mt: 2 }}
                inputProps={{ maxLength: 2000, autoCapitalize: 'sentences' }}
              />
              {record.stepId && (
                <Typography variant="body2" sx={{ mt: 1.5 }}>
                  Your first step is on your list of{' '}
                  <MuiLink component="button" type="button" onClick={() => leave('/steps')} sx={{ font: 'inherit', verticalAlign: 'baseline' }}>
                    small steps
                  </MuiLink>
                  .
                </Typography>
              )}
            </>
          )}

          <Box sx={{ mt: 4, display: 'flex', gap: 1.5, flexDirection: { xs: 'column', sm: 'row' }, flexWrap: 'wrap' }}>
            {!finished && (
              <Button onClick={finish} variant="contained" size="large" disabled={empty}>
                Finish and save
              </Button>
            )}
            {finished && (
              <Button onClick={() => leave('/problems')} variant="contained" size="large">
                Done
              </Button>
            )}
            <Button onClick={() => go(0)} variant="outlined" size="large">
              {finished ? 'Change something' : 'Go back and change something'}
            </Button>
            <Button onClick={() => setAsking(true)} color="error" size="large">
              Delete
            </Button>
          </Box>
          {!finished && record.firstStep.trim() && (
            <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>
              Finishing adds your first step to your small steps.
            </Typography>
          )}
        </>
      )}

      {!onSummary && (
        <>
          <Box sx={{ mt: 4, display: 'flex', gap: 1.5, flexDirection: { xs: 'column-reverse', sm: 'row' } }}>
            {step > 0 && (
              <Button onClick={() => go(step - 1)} variant="outlined" size="large">
                Back
              </Button>
            )}
            <Button onClick={() => go(step + 1)} variant="contained" size="large" endIcon={<ArrowForward />} sx={{ flexGrow: { sm: 1 } }}>
              {STEPS[step].next}
            </Button>
          </Box>
          <Typography variant="body2" sx={{ mt: 3, color: 'text.secondary' }}>
            If this is stirring up too much, it is fine to stop. Your work is saved.{' '}
            <MuiLink component="button" type="button" onClick={() => leave('/exercises/grounding')} sx={{ verticalAlign: 'baseline', font: 'inherit' }}>
              Pause and try grounding
            </MuiLink>
          </Typography>
        </>
      )}

      <ConfirmDialog
        open={asking}
        title="Delete this problem record?"
        text="It will be removed from this device. There is no copy anywhere else, so it cannot be brought back. A small step made from it stays on your list."
        confirmLabel="Delete"
        onClose={() => setAsking(false)}
        onConfirm={remove}
      />
    </>
  )
}
