'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Alert, Box, Button, Card, CardContent, Link as MuiLink, TextField, Typography } from '@mui/material'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ChipPicker, Eyebrow, PrivateNote, whenText } from '../components/bits'
import { tokens } from '../theme'
import { addStep, deleteStep, lookBackOnStep, reopenStep, useAppState, type SmallStep, type StepAfter, type StepKind, type StepStatus } from '../lib/store'
import { queryParam } from '../lib/url'

/**
 * Small steps: the practice that goes with the lesson "Doing a little before you feel like
 * it". A person plans one small action, and afterwards notes how it went. The wording comes
 * from that lesson. Nothing here is counted, timed or marked late.
 */
export const KIND_LABEL: Record<Exclude<StepKind, ''>, string> = {
  achievement: 'A sense of achievement',
  pleasure: 'Something pleasant',
  connection: 'Time with people',
}
export const STATUS_LABEL: Record<Exclude<StepStatus, 'planned'>, string> = { done: 'I did it', partly: 'I did part of it', not_done: 'Not this time' }
export const AFTER_LABEL: Record<Exclude<StepAfter, ''>, string> = { worse: 'Worse', same: 'About the same', little_better: 'A little better', better: 'Better' }

const keyOf = <K extends string>(labels: Record<K, string>, label: string | undefined): K | '' => (Object.keys(labels) as K[]).find((k) => labels[k] === label) ?? ''

function LookBack({ step, onDone }: { step: SmallStep; onDone: () => void }) {
  const [status, setStatus] = useState<Exclude<StepStatus, 'planned'> | ''>('')
  const [after, setAfter] = useState<StepAfter>('')
  const [noticed, setNoticed] = useState('')
  const [missing, setMissing] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  const save = () => {
    if (!status) {
      setMissing(true)
      return
    }
    lookBackOnStep(step.id, { status, after: status === 'not_done' ? '' : after, noticed })
    onDone()
  }

  return (
    <Box sx={{ mt: 2, pt: 2, borderTop: `1px solid ${tokens.outlineVariant}` }}>
      <Typography variant="h4" component="h3" ref={heading} tabIndex={-1} sx={{ outline: 'none' }}>
        How did it go?
      </Typography>
      <Box sx={{ mt: 1.5 }}>
        <ChipPicker
          label="How did it go?"
          options={Object.values(STATUS_LABEL)}
          value={status ? [STATUS_LABEL[status]] : []}
          onChange={(v) => {
            setStatus(keyOf(STATUS_LABEL, v[0]))
            setMissing(false)
          }}
        />
      </Box>
      {missing && (
        <Alert severity="info" role="alert" sx={{ mt: 2 }}>
          Choose one of the three. &ldquo;Not this time&rdquo; is a fine answer.
        </Alert>
      )}
      {status === 'not_done' && (
        <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>
          That is information, not failure. A smaller version may be easier to start.
        </Typography>
      )}
      {(status === 'done' || status === 'partly') && (
        <>
          <Typography sx={{ mt: 3, fontWeight: 700 }}>Compared with before, I felt (optional)</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
            A small change counts. So does no change.
          </Typography>
          <ChipPicker label="Compared with before, I felt" options={Object.values(AFTER_LABEL)} value={after ? [AFTER_LABEL[after]] : []} onChange={(v) => setAfter(keyOf(AFTER_LABEL, v[0]))} />
        </>
      )}
      <TextField
        label="What I noticed (optional)"
        value={noticed}
        onChange={(e) => setNoticed(e.target.value)}
        fullWidth
        multiline
        minRows={2}
        sx={{ mt: 3 }}
        inputProps={{ maxLength: 1000 }}
      />
      <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button onClick={save} variant="contained">
          Save how it went
        </Button>
        <Button onClick={onDone} color="inherit">
          Not now
        </Button>
      </Box>
    </Box>
  )
}

function StepCard({ step, onDelete, onSmaller }: { step: SmallStep; onDelete: () => void; onSmaller: () => void }) {
  const [looking, setLooking] = useState(false)
  const planned = step.status === 'planned'
  return (
    <Card component="li" sx={{ listStyle: 'none' }}>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
          <Eyebrow>{planned ? 'Planned' : STATUS_LABEL[step.status as Exclude<StepStatus, 'planned'>]}</Eyebrow>
          <Typography component="span" variant="caption" color="text.secondary">
            {whenText(step.lookedBackAt ?? step.createdAt)}
          </Typography>
        </Box>
        <Typography sx={{ mt: 1, fontWeight: 700, overflowWrap: 'anywhere' }}>{step.what}</Typography>
        {step.when && (
          <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
            {step.when}
          </Typography>
        )}
        {step.kind && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {KIND_LABEL[step.kind]}
          </Typography>
        )}
        {!planned && step.after && (
          <Typography variant="body2" sx={{ mt: 1 }}>
            Compared with before: {AFTER_LABEL[step.after].toLowerCase()}
          </Typography>
        )}
        {!planned && step.noticed && (
          <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {step.noticed}
          </Typography>
        )}

        {looking ? (
          <LookBack step={step} onDone={() => setLooking(false)} />
        ) : (
          <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {planned ? (
              <Button onClick={() => setLooking(true)} variant="contained" size="small" aria-label={`Look back on: ${step.what}`}>
                Look back on it
              </Button>
            ) : (
              <>
                <Button onClick={() => reopenStep(step.id)} variant="outlined" size="small" aria-label={`Plan it again: ${step.what}`}>
                  Plan it again
                </Button>
                {step.status === 'not_done' && (
                  <Button onClick={onSmaller} variant="outlined" size="small">
                    Plan a smaller version
                  </Button>
                )}
              </>
            )}
            <Button onClick={onDelete} size="small" color="inherit" aria-label={`Delete the step: ${step.what}`}>
              Delete
            </Button>
          </Box>
        )}
      </CardContent>
    </Card>
  )
}

export default function Steps() {
  const state = useAppState()
  const [what, setWhat] = useState('')
  const [when, setWhen] = useState('')
  const [kind, setKind] = useState<StepKind>('')
  const [missing, setMissing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [toDelete, setToDelete] = useState<string | null>(null)
  const whatField = useRef<HTMLInputElement>(null)

  // A lesson or a problem record can hand over the wording of a step.
  useEffect(() => {
    const given = queryParam('what')
    if (given) setWhat(given.slice(0, 300))
  }, [])

  if (!state) return null

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!what.trim()) {
      setMissing(true)
      whatField.current?.focus()
      return
    }
    addStep({ what, when, kind })
    setWhat('')
    setWhen('')
    setKind('')
    setMissing(false)
    setSaved(true)
  }

  const smaller = (step: SmallStep) => {
    setWhat(step.what)
    setWhen('')
    setKind(step.kind)
    setSaved(false)
    whatField.current?.focus()
    whatField.current?.scrollIntoView({ block: 'center' })
  }

  const planned = state.steps.filter((s) => s.status === 'planned')
  const lookedBack = state.steps.filter((s) => s.status !== 'planned').sort((a, b) => (b.lookedBackAt ?? b.updatedAt).localeCompare(a.lookedBackAt ?? a.updatedAt))

  return (
    <>
      <Typography variant="h1">Small steps</Typography>
      <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>
        One small action, chosen ahead of time and small enough for a bad day. Afterwards, notice how you feel compared with before.{' '}
        <MuiLink component={Link} href="/learn/small-steps">
          Read the lesson
        </MuiLink>
      </Typography>
      <Box sx={{ mt: 2 }}>
        <PrivateNote />
      </Box>

      <Card sx={{ mt: 3 }} component="section" aria-labelledby="plan-step-title">
        <CardContent sx={{ p: { xs: 2.5, md: 3 }, '&:last-child': { pb: { xs: 2.5, md: 3 } } }}>
          <Typography variant="h2" id="plan-step-title" sx={{ fontSize: '1.25rem' }}>
            Plan a small step
          </Typography>
          <Box component="form" onSubmit={save} noValidate>
            <TextField
              label="What I will do"
              helperText="Something that used to matter to you, or that you used to enjoy. Ten minutes is plenty."
              value={what}
              onChange={(e) => {
                setWhat(e.target.value)
                setMissing(false)
                setSaved(false)
              }}
              fullWidth
              sx={{ mt: 2.5 }}
              inputRef={whatField}
              inputProps={{ maxLength: 300, autoCapitalize: 'sentences' }}
              autoComplete="off"
            />
            <TextField
              label="When and where (optional)"
              helperText="For example: after I eat this evening, to the junction and back."
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              fullWidth
              sx={{ mt: 2.5 }}
              inputProps={{ maxLength: 200, autoCapitalize: 'sentences' }}
              autoComplete="off"
            />
            <Typography sx={{ mt: 3, fontWeight: 700 }}>What kind of step is it? (optional)</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
              Over time, a mix of the three is worth having.
            </Typography>
            <ChipPicker label="What kind of step is it?" options={Object.values(KIND_LABEL)} value={kind ? [KIND_LABEL[kind]] : []} onChange={(v) => setKind(keyOf(KIND_LABEL, v[0]))} />
            {missing && (
              <Alert severity="info" role="alert" sx={{ mt: 2.5 }}>
                Write what you will do, in a few words, to save a step.
              </Alert>
            )}
            <Button type="submit" variant="contained" size="large" sx={{ mt: 3, width: { xs: '100%', sm: 'auto' } }}>
              Save this step
            </Button>
            <Box role="status">
              {saved && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  Saved. Come back afterwards and look back on it, whether or not it happened.
                </Alert>
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Typography variant="h2" sx={{ mt: 5 }}>
        Steps you have planned
      </Typography>
      {planned.length === 0 ? (
        <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
          None at the moment.
        </Typography>
      ) : (
        <Box component="ul" aria-label="Steps you have planned" sx={{ p: 0, m: 0, mt: 2, display: 'grid', gap: 1.5 }}>
          {planned.map((s) => (
            <StepCard key={s.id} step={s} onDelete={() => setToDelete(s.id)} onSmaller={() => smaller(s)} />
          ))}
        </Box>
      )}

      {lookedBack.length > 0 && (
        <>
          <Typography variant="h2" sx={{ mt: 5 }}>
            Steps you have looked back on
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
            Your own notes, newest first. They are not a score.
          </Typography>
          <Box component="ul" aria-label="Steps you have looked back on" sx={{ p: 0, m: 0, mt: 2, display: 'grid', gap: 1.5 }}>
            {lookedBack.map((s) => (
              <StepCard key={s.id} step={s} onDelete={() => setToDelete(s.id)} onSmaller={() => smaller(s)} />
            ))}
          </Box>
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this step?"
        text="It will be removed from this device. There is no copy anywhere else, so it cannot be brought back."
        confirmLabel="Delete"
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteStep(toDelete)
          setToDelete(null)
        }}
      />
    </>
  )
}
