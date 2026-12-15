'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Box, Button, LinearProgress, Link as MuiLink, TextField, Typography } from '@mui/material'
import ArrowBack from '@mui/icons-material/ArrowBack'
import ArrowForward from '@mui/icons-material/ArrowForward'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ChipPicker, Eyebrow, PrivateNote, Scale } from '../components/bits'
import { mono, tokens } from '../theme'
import { FEELINGS, THINKING_PATTERNS } from '../lib/content'
import { blankThoughtRecord, deleteThoughtRecord, getState, saveThoughtRecord, thoughtRecordHasContent, type ThoughtRecord } from '../lib/store'
import { queryParam } from '../lib/url'

/**
 * The seven steps, in the order the PRD gives: situation, thought, feeling and its strength,
 * evidence for, evidence against, balanced thought, feeling again. Step 7 is the summary.
 * Every step can be left empty. The aim is a balanced view, never forced positivity.
 */
const STEPS = [
  { title: 'What happened?', next: 'Next: the thought' },
  { title: 'What went through your mind?', next: 'Next: the feeling' },
  { title: 'How did it make you feel?', next: 'Next: the evidence' },
  { title: 'What supports this thought?', next: 'Next: the other side' },
  { title: 'What does not fully support it?', next: 'Next: a balanced view' },
  { title: 'What is a more balanced way to see this?', next: 'Next: the feeling now' },
  { title: 'How strong is the feeling now?', next: 'See the summary' },
]
const SUMMARY = STEPS.length

function Quote({ label, text }: { label: string; text: string }) {
  if (!text.trim()) return null
  return (
    <Box sx={{ mt: 2, p: 2, borderRadius: '12px', bgcolor: tokens.surfaceLow, borderLeft: `4px solid ${tokens.outlineVariant}` }}>
      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
        {label}
      </Typography>
      <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{text}</Typography>
    </Box>
  )
}

function Field({ label, hint, value, onChange, rows = 5 }: { label: string; hint: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return (
    <TextField
      label={label}
      helperText={hint}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      multiline
      minRows={rows}
      fullWidth
      sx={{ mt: 3 }}
      inputProps={{ maxLength: 4000, autoCapitalize: 'sentences' }}
      FormHelperTextProps={{ sx: { fontSize: '0.875rem', mx: 0.5 } }}
    />
  )
}

function SummaryRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={{ py: 2, borderTop: `1px solid ${tokens.outlineVariant}` }}>
      <Typography component="dt" variant="caption" sx={{ color: 'text.secondary', display: 'block', fontWeight: 700 }}>
        {label}
      </Typography>
      <Typography component="dd" sx={{ m: 0, mt: 0.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
        {children}
      </Typography>
    </Box>
  )
}

export default function ThoughtRecordFlow() {
  const router = useRouter()
  const [record, setRecord] = useState<ThoughtRecord | null>(null)
  const [step, setStep] = useState(0)
  const [asking, setAsking] = useState(false)
  const latest = useRef<ThoughtRecord | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const firstPaint = useRef(true)
  const closed = useRef(false)

  // Open the record named in the address, or start a new one.
  useEffect(() => {
    const id = queryParam('id')
    const found = id ? getState().thoughtRecords.find((r) => r.id === id) : undefined
    const start = found ?? blankThoughtRecord()
    // Put the record's id in the address, so reloading the page carries on with the same one.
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
      // Once the person has finished, left or deleted, a late save must not undo that.
      if (latest.current) saveThoughtRecord(record)
    }, 400)
    return () => window.clearTimeout(timer)
  }, [record])
  useEffect(
    () => () => {
      if (latest.current) saveThoughtRecord(latest.current)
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

  const patch = useCallback((change: Partial<ThoughtRecord>) => setRecord((r) => (r ? { ...r, ...change } : r)), [])

  if (!record) return null

  const feelingNow = record.emotionIntensity ?? 5
  const feelingAfter = record.reRating ?? feelingNow

  const go = (to: number) => {
    // Leaving a rating step keeps the number that was on the screen.
    const change: Partial<ThoughtRecord> = { step: to }
    if (step === 2 && record.emotionIntensity === null && record.emotions.length > 0) change.emotionIntensity = feelingNow
    if (step === 6 && record.reRating === null && record.emotionIntensity !== null) change.reRating = feelingAfter
    patch(change)
    setStep(to)
  }

  const leave = (to: string) => {
    if (latest.current) saveThoughtRecord({ ...latest.current, step: Math.min(step, SUMMARY) })
    closed.current = true
    latest.current = null
    router.push(to)
  }

  const finish = () => {
    const done: ThoughtRecord = { ...record, status: 'complete', step: SUMMARY }
    saveThoughtRecord(done)
    closed.current = true
    latest.current = null
    router.push('/thought-records')
  }

  const remove = () => {
    deleteThoughtRecord(record.id)
    closed.current = true
    latest.current = null
    router.push('/thought-records')
  }

  const onSummary = step === SUMMARY
  const finished = record.status === 'complete'
  const empty = !thoughtRecordHasContent(record)

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
        <Button onClick={() => leave('/thought-records')} startIcon={<ArrowBack />} size="small" color="inherit" sx={{ ml: -1.5 }}>
          {finished ? 'All thought records' : 'Save and exit'}
        </Button>
        <Typography component="p" sx={{ fontFamily: mono, fontSize: '0.8125rem', color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {onSummary ? 'Thought record · Summary' : `Thought record · Step ${step + 1} of ${STEPS.length}`}
        </Typography>
      </Box>
      {!onSummary && (
        <LinearProgress variant="determinate" value={((step + 1) / STEPS.length) * 100} aria-label={`Step ${step + 1} of ${STEPS.length}`} sx={{ mt: 1.5, height: 6, borderRadius: 9999, bgcolor: tokens.surfaceHigh }} />
      )}

      <Box sx={{ mt: 3 }}>
        <PrivateNote />
      </Box>

      <Typography variant="h1" sx={{ mt: 2, outline: 'none' }} ref={heading} tabIndex={-1}>
        {onSummary ? 'Your thought record' : STEPS[step].title}
      </Typography>

      {step === 0 && (
        <>
          <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>Just the facts, as a camera would record them: where you were, who was there, what was said or done.</Typography>
          <Field label="The situation" hint="A sentence or two is enough." value={record.situation} onChange={(v) => patch({ situation: v })} rows={4} />
        </>
      )}

      {step === 1 && (
        <>
          <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>Write it as it sounded in your head. There is no right or wrong wording.</Typography>
          <Field label="The thought" hint="If it came as a question, such as “What if I fail?”, write the statement behind it." value={record.thoughts} onChange={(v) => patch({ thoughts: v })} rows={4} />
          <Typography sx={{ mt: 4, fontWeight: 700 }}>Notice a familiar pattern? (optional)</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
            Skip this if no pattern fits, or if looking for one makes things worse.{' '}
            <MuiLink component={Link} href="/learn/thinking-patterns">
              What the patterns mean
            </MuiLink>
          </Typography>
          <ChipPicker label="Thinking patterns" options={THINKING_PATTERNS} value={record.patterns} onChange={(v) => patch({ patterns: v })} multiple />
        </>
      )}

      {step === 2 && (
        <>
          <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>Choose any that fit. One word is enough.</Typography>
          <Box sx={{ mt: 3 }}>
            <ChipPicker label="Feelings" options={FEELINGS} value={record.emotions} onChange={(v) => patch({ emotions: v })} multiple />
          </Box>
          <Box sx={{ mt: 4 }}>
            <Scale label="How strong is the feeling right now?" value={feelingNow} onChange={(v) => patch({ emotionIntensity: v })} />
          </Box>
        </>
      )}

      {step === 3 && (
        <>
          <Quote label="The thought" text={record.thoughts} />
          <Typography sx={{ mt: 2, color: 'text.secondary' }}>List the facts that make the thought seem true. Facts are things that happened and that someone else could confirm.</Typography>
          <Field label="What supports it" hint="Feelings and predictions are real, but they are not evidence." value={record.evidenceFor} onChange={(v) => patch({ evidenceFor: v })} />
        </>
      )}

      {step === 4 && (
        <>
          <Quote label="The thought" text={record.thoughts} />
          <Typography sx={{ mt: 2, color: 'text.secondary' }}>Now the other side. These questions may help:</Typography>
          <Box component="ul" sx={{ mt: 1, mb: 0, pl: 2.5, color: 'text.secondary', display: 'grid', gap: 0.5 }}>
            <li>Has there been a time when this was not true, even slightly?</li>
            <li>What would I say to a close friend who had this thought?</li>
            <li>What might I be leaving out because of how I feel right now?</li>
          </Box>
          <Field label="What does not fully support it" hint="It is fine if you can find only one thing, or nothing yet." value={record.evidenceAgainst} onChange={(v) => patch({ evidenceAgainst: v })} />
        </>
      )}

      {step === 5 && (
        <>
          <Quote label="The thought" text={record.thoughts} />
          <Quote label="What supports it" text={record.evidenceFor} />
          <Quote label="What does not fully support it" text={record.evidenceAgainst} />
          <Typography sx={{ mt: 2, color: 'text.secondary' }}>
            Put both sides into one sentence you can believe at least a little. It does not need to be cheerful. Try: what is true in the thought, then “but” or “and”, then what the other evidence
            shows.
          </Typography>
          <Field label="A more balanced thought" hint="If nothing comes, leave it blank. You can come back to it." value={record.balancedThought} onChange={(v) => patch({ balancedThought: v })} rows={4} />
        </>
      )}

      {step === 6 && (
        <>
          <Quote label="Your balanced thought" text={record.balancedThought} />
          <Typography sx={{ mt: 2, color: 'text.secondary' }}>
            Read it once more, then rate the feeling again{record.emotions.length ? ` (${record.emotions.join(', ').toLowerCase()})` : ''}. It may be lower, the same or higher. Whatever it is, that
            is useful to know.
          </Typography>
          <Box sx={{ mt: 4 }}>
            <Scale label="How strong is the feeling now?" value={feelingAfter} onChange={(v) => patch({ reRating: v })} />
          </Box>
        </>
      )}

      {onSummary && (
        <>
          <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>
            {empty ? 'Nothing has been written in this record yet.' : 'Here is what you worked through. You can change any part of it.'}
          </Typography>

          {record.emotionIntensity !== null && record.reRating !== null && (
            <Box sx={{ mt: 3, p: 3, borderRadius: '16px', bgcolor: tokens.secondaryContainer, color: tokens.onSecondaryContainer }}>
              <Eyebrow>Strength of the feeling</Eyebrow>
              <Typography sx={{ mt: 0.5, fontFamily: mono, fontSize: '1.5rem', fontWeight: 500 }}>
                Before {record.emotionIntensity} / 10 · After {record.reRating} / 10
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                {record.reRating < record.emotionIntensity
                  ? 'The feeling eased a little. Notice what helped.'
                  : record.reRating === record.emotionIntensity
                    ? 'The feeling stayed about the same. That is common, and looking at the thought still counts.'
                    : 'The feeling is stronger than before. Looking closely at a painful thought can do that. Be gentle with yourself, and consider grounding or talking to someone.'}
              </Typography>
            </Box>
          )}

          <Box component="dl" sx={{ mt: 3, mb: 0 }}>
            {record.situation.trim() && <SummaryRow label="What happened">{record.situation}</SummaryRow>}
            {record.thoughts.trim() && <SummaryRow label="The thought">{record.thoughts}</SummaryRow>}
            {record.patterns.length > 0 && <SummaryRow label="Patterns you noticed">{record.patterns.join(', ')}</SummaryRow>}
            {record.emotions.length > 0 && <SummaryRow label="How it felt">{record.emotions.join(', ')}</SummaryRow>}
            {record.evidenceFor.trim() && <SummaryRow label="What supports it">{record.evidenceFor}</SummaryRow>}
            {record.evidenceAgainst.trim() && <SummaryRow label="What does not fully support it">{record.evidenceAgainst}</SummaryRow>}
            {record.balancedThought.trim() && <SummaryRow label="A more balanced thought">{record.balancedThought}</SummaryRow>}
          </Box>

          <Box sx={{ mt: 3, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, flexWrap: 'wrap' }}>
            {!finished && (
              <Button onClick={finish} variant="contained" size="large">
                {empty ? 'Close' : 'Finish and save'}
              </Button>
            )}
            <Button onClick={() => go(0)} variant="outlined" size="large">
              {finished ? 'Edit this record' : 'Go back and change something'}
            </Button>
            {!empty && (
              <Button onClick={() => setAsking(true)} color="inherit" size="large">
                Delete
              </Button>
            )}
          </Box>
        </>
      )}

      {!onSummary && (
        <>
          <Box sx={{ mt: 4, display: 'flex', flexDirection: { xs: 'column-reverse', sm: 'row' }, gap: 1.5 }}>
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
        title="Delete this thought record?"
        text="It will be removed from this device. There is no copy anywhere else, so it cannot be brought back."
        confirmLabel="Delete"
        onClose={() => setAsking(false)}
        onConfirm={remove}
      />
    </>
  )
}
