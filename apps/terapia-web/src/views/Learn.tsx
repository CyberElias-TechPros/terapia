'use client'

import Link from 'next/link'
import { Box, Card, CardActionArea, Link as MuiLink, Typography } from '@mui/material'
import CheckCircle from '@mui/icons-material/CheckCircle'
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked'
import { Eyebrow } from '../components/bits'
import { mono, tokens } from '../theme'
import { LESSONS, LEVELS } from '../lib/content'
import { useAppState } from '../lib/store'

export default function Learn() {
  const state = useAppState()
  const read = new Set(state?.lessonProgress.map((p) => p.slug))
  const kept = (state?.savedLessons ?? []).map((slug) => LESSONS.find((l) => l.slug === slug)).filter((l): l is (typeof LESSONS)[number] => Boolean(l))

  return (
    <>
      <Typography variant="h1">Learn</Typography>
      <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>
        Nine short lessons in five levels. The order is a suggestion. Read whichever is useful, and come back to any of them as often as you like.
      </Typography>

      {kept.length > 0 && (
        <Box component="nav" aria-labelledby="kept-lessons" sx={{ mt: 4, p: 2.5, borderRadius: '16px', bgcolor: tokens.surfaceLow }}>
          <Typography variant="h2" id="kept-lessons" sx={{ fontSize: '1.125rem' }}>
            Kept to come back to
          </Typography>
          <Box component="ul" sx={{ m: 0, mt: 1, pl: 2.5, display: 'grid', gap: 0.5 }}>
            {kept.map((l) => (
              <li key={l.slug}>
                <MuiLink component={Link} href={`/learn/${l.slug}`} data-kept>
                  {l.title}
                </MuiLink>
              </li>
            ))}
          </Box>
        </Box>
      )}

      {LEVELS.map((lvl) => {
        const lessons = LESSONS.filter((l) => l.level === lvl.level)
        return (
          <Box component="section" key={lvl.level} sx={{ mt: 5 }} aria-labelledby={`level-${lvl.level}`}>
            <Eyebrow>Level {lvl.level}</Eyebrow>
            <Typography variant="h2" id={`level-${lvl.level}`} sx={{ mt: 0.5 }}>
              {lvl.title}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {lvl.about}
            </Typography>
            <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2, display: 'grid', gap: 1.5 }}>
              {lessons.map((l) => {
                const done = read.has(l.slug)
                return (
                  <Card component="li" key={l.slug}>
                    <CardActionArea component={Link} href={`/learn/${l.slug}`} sx={{ p: 2.5, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-start', gap: 2 }}>
                      {done ? <CheckCircle sx={{ color: tokens.primary, mt: 0.25 }} /> : <RadioButtonUnchecked sx={{ color: tokens.outline, mt: 0.25 }} />}
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="h3">{l.title}</Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          {l.summary}
                        </Typography>
                        <Typography component="p" sx={{ fontFamily: mono, fontSize: '0.8125rem', color: 'text.secondary', mt: 0.5 }}>
                          about {l.minutes} min{done ? ' · read' : ''}
                        </Typography>
                      </Box>
                    </CardActionArea>
                  </Card>
                )
              })}
            </Box>
          </Box>
        )
      })}
    </>
  )
}
