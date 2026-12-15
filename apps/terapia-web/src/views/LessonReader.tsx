'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Alert, Box, Button, Card, CardContent, FormControl, FormControlLabel, FormLabel, Radio, RadioGroup, Typography } from '@mui/material'
import ArrowBack from '@mui/icons-material/ArrowBack'
import CheckCircle from '@mui/icons-material/CheckCircle'
import { Eyebrow } from '../components/bits'
import { tokens } from '../theme'
import { TEACHING_VOICE } from '../lib/site'
import { BIBLE_VERSIONS, DEFAULT_VERSION, LESSONS, LEVELS, SCRIPTURE_READER, isVersionId, lessonBySlug, type Block, type CheckQuestion, type Scripture } from '../lib/content'
import BookmarkBorder from '@mui/icons-material/BookmarkBorder'
import Bookmark from '@mui/icons-material/Bookmark'
import { completeLesson, keepLesson, savePreferences, uncompleteLesson, useAppState } from '../lib/store'

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'h':
      return (
        <Typography variant="h2" sx={{ mt: 4, mb: 1.5, fontSize: '1.375rem' }}>
          {block.text}
        </Typography>
      )
    case 'p':
      return <Typography sx={{ mb: 2 }}>{block.text}</Typography>
    case 'list':
      return (
        <Box component="ul" sx={{ mt: 0, mb: 2, pl: 2.5, display: 'grid', gap: 1 }}>
          {block.items.map((item) => (
            <Typography component="li" key={item}>
              {item}
            </Typography>
          ))}
        </Box>
      )
    case 'example':
      return (
        <Box component="aside" aria-label={`Example: ${block.title}`} sx={{ my: 3, p: 2.5, borderRadius: '16px', bgcolor: tokens.surfaceLow, borderLeft: `4px solid ${tokens.primaryContainer}` }}>
          <Eyebrow>Example</Eyebrow>
          <Typography variant="h3" sx={{ mt: 0.5, mb: 1 }}>
            {block.title}
          </Typography>
          <Typography sx={{ whiteSpace: 'pre-line' }}>{block.text}</Typography>
        </Box>
      )
    case 'note':
      return (
        <Box role="note" sx={{ my: 3, p: 2.5, borderRadius: '16px', bgcolor: tokens.crisisContainer, color: tokens.onCrisisContainer }}>
          <Typography>{block.text}</Typography>
        </Box>
      )
    default:
      return null
  }
}

/**
 * The lesson's passage, in the translation the reader picks. The choice is remembered on this
 * device, so the next lesson opens in the same translation. The words are never altered: where
 * The Message groups verses, the reference names the verses the words are taken from.
 */
function ScriptureSection({ scripture, chosen }: { scripture: Scripture; chosen: string | undefined }) {
  const id = isVersionId(chosen) ? chosen : DEFAULT_VERSION
  const version = BIBLE_VERSIONS.find((v) => v.id === id) ?? BIBLE_VERSIONS[0]
  const passage = scripture.versions[id]
  return (
    <Box component="section" aria-labelledby="from-scripture" sx={{ mt: 5, p: { xs: 2.5, sm: 3 }, borderRadius: '16px', bgcolor: tokens.surfaceHigh }}>
      <Typography id="from-scripture" variant="h2" sx={{ fontSize: '1.375rem' }}>
        From Scripture
      </Typography>

      <Box role="group" aria-label="Bible translation" sx={{ mt: 2, display: { xs: 'grid', sm: 'flex' }, gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: { xs: 0.5, sm: 1 } }}>
        {BIBLE_VERSIONS.map((v) => {
          const on = v.id === id
          return (
            <Button
              key={v.id}
              size="small"
              variant={on ? 'contained' : 'outlined'}
              aria-pressed={on}
              aria-label={`${v.id}, ${v.name}`}
              title={v.name}
              onClick={() => savePreferences({ bibleVersion: v.id })}
              sx={{ minWidth: { xs: 0, sm: 56 }, minHeight: 44, px: { xs: 0.5, sm: 1.5 }, letterSpacing: '0.02em' }}
            >
              {v.id}
            </Button>
          )
        })}
      </Box>

      <Box aria-live="polite">
        <Typography
          component="blockquote"
          sx={{ m: 0, mt: 2.5, fontFamily: 'var(--font-heading), Georgia, serif', fontSize: '1.125rem', lineHeight: 1.6, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}
        >
          {passage.text}
        </Typography>
        <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
          {passage.part ? 'From ' : ''}
          {passage.ref} ({version.id})
        </Typography>
      </Box>

      <Typography variant="body2" sx={{ mt: 3, fontWeight: 700, color: 'text.secondary' }}>
        Reflection · {TEACHING_VOICE}
      </Typography>
      <Typography sx={{ mt: 0.5 }}>{scripture.reflect}</Typography>

      <Typography variant="caption" component="p" sx={{ mt: 2, color: 'text.secondary', lineHeight: 1.5 }}>
        {version.notice ?? `${version.name}. Public domain.`}
        {SCRIPTURE_READER.name && SCRIPTURE_READER.checkedOn ? ` Passage and reflection checked by ${SCRIPTURE_READER.name}, ${SCRIPTURE_READER.checkedOn}.` : ''}
      </Typography>
    </Box>
  )
}

/** One question. Choosing an answer shows a short explanation; nothing is scored or stored. */
function Check({ q, index }: { q: CheckQuestion; index: number }) {
  const [chosen, setChosen] = useState<number | null>(null)
  const right = chosen === q.answer
  return (
    <FormControl component="fieldset" sx={{ display: 'block', mt: index ? 3 : 0 }}>
      <FormLabel component="legend" sx={{ fontWeight: 700, color: 'text.primary', '&.Mui-focused': { color: 'text.primary' }, mb: 0.5 }}>
        {q.question}
      </FormLabel>
      <RadioGroup value={chosen === null ? '' : String(chosen)} onChange={(e) => setChosen(Number(e.target.value))}>
        {q.options.map((option, i) => (
          <FormControlLabel key={option} value={String(i)} control={<Radio />} label={option} sx={{ alignItems: 'flex-start', '& .MuiFormControlLabel-label': { pt: 1.1 } }} />
        ))}
      </RadioGroup>
      {chosen !== null && (
        <Alert severity={right ? 'success' : 'info'} role="status" sx={{ mt: 1 }}>
          {right ? 'Yes. ' : `Not quite. A better answer is "${q.options[q.answer]}". `}
          {q.explain}
        </Alert>
      )}
    </FormControl>
  )
}

export default function LessonReader({ slug }: { slug: string }) {
  const state = useAppState()
  const lesson = lessonBySlug(slug)
  if (!lesson) return null
  const index = LESSONS.findIndex((l) => l.slug === slug)
  const next = LESSONS[index + 1]
  const level = LEVELS.find((l) => l.level === lesson.level)
  const done = Boolean(state?.lessonProgress.some((p) => p.slug === slug))
  const kept = Boolean(state?.savedLessons.includes(slug))

  return (
    <article>
      <Button component={Link} href="/learn" startIcon={<ArrowBack />} size="small" color="inherit" sx={{ ml: -1.5, mb: 1 }}>
        All lessons
      </Button>
      <Eyebrow>
        Level {lesson.level} · {level?.title} · about {lesson.minutes} min
      </Eyebrow>
      <Typography variant="h1" sx={{ mt: 1 }}>
        {lesson.title}
      </Typography>

      <Typography variant="body2" role="note" sx={{ mt: 2, color: 'text.secondary' }}>
        {lesson.review.status === 'approved' && lesson.review.reviewer ? `Reviewed by ${lesson.review.reviewer}${lesson.review.date ? `, ${lesson.review.date}` : ''}. ` : ''}
        General education, not advice about your own situation.
      </Typography>
      <Button onClick={() => keepLesson(slug, !kept)} aria-pressed={kept} startIcon={kept ? <Bookmark /> : <BookmarkBorder />} variant="outlined" size="small" sx={{ mt: 2 }}>
        {kept ? 'Kept to come back to' : 'Keep to come back to'}
      </Button>

      <Box sx={{ mt: 4 }}>
        {lesson.blocks.map((b, i) => (
          <BlockView key={i} block={b} />
        ))}
      </Box>

      <ScriptureSection scripture={lesson.scripture} chosen={state?.preferences.bibleVersion} />

      {lesson.check.length > 0 && (
        <Card sx={{ mt: 5 }}>
          <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
            <Typography variant="h2" sx={{ fontSize: '1.375rem' }}>
              Check your understanding
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
              Optional, and not marked. It is only here to help the idea settle.
            </Typography>
            {lesson.check.map((q, i) => (
              <Check key={q.question} q={q} index={i} />
            ))}
          </CardContent>
        </Card>
      )}

      <Box sx={{ mt: 4, p: 3, borderRadius: '16px', bgcolor: tokens.surfaceLow }}>
        {done ? (
          <>
            <Typography role="status" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700 }}>
              <CheckCircle sx={{ color: tokens.primary }} /> Marked as read
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
              Reading a lesson is a step in learning the skill. It is not a measure of how you are.
            </Typography>
            <Box sx={{ mt: 2, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, flexWrap: 'wrap' }}>
              {lesson.tryNext && (
                <Button component={Link} href={lesson.tryNext.href} variant="contained">
                  {lesson.tryNext.label}
                </Button>
              )}
              {next && lesson.tryNext?.href !== `/learn/${next.slug}` && (
                <Button component={Link} href={`/learn/${next.slug}`} variant="outlined">
                  Next lesson: {next.title}
                </Button>
              )}
              <Button onClick={() => uncompleteLesson(slug)} color="inherit">
                Mark as not read
              </Button>
            </Box>
          </>
        ) : (
          <>
            <Typography sx={{ fontWeight: 700 }}>Finished reading?</Typography>
            <Button onClick={() => completeLesson(slug)} variant="contained" sx={{ mt: 1.5 }}>
              Mark as read
            </Button>
          </>
        )}
      </Box>
    </article>
  )
}
