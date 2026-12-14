'use client'

import { Alert, Box, Button, Card, CardContent, Chip, Container, Typography } from '@mui/material'
import CheckCircle from '@mui/icons-material/CheckCircle'
import Replay from '@mui/icons-material/Replay'
import { useEffect, useState } from 'react'
import { Link } from '../lib/router'
import { getExam, getSubjectByCode, subjectName } from '../lib/store'
import { useAuth } from '../lib/auth'
import { track } from '../lib/analytics'
import { getMistakes, type CbtError, type MistakeList } from '../lib/cbt'
import { subjectStyle } from '../lib/visuals'

function ago(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 30) return `${days} days ago`
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })
}

/**
 * Every question the learner got wrong — in practice or in a marked mock — and has not yet
 * answered correctly. A drill serves ten of them; each one answered right leaves the list.
 */
export default function Mistakes() {
  const { profile } = useAuth()
  const exam = getExam(profile?.examType)
  const [list, setList] = useState<MistakeList | null>(null)
  const [failure, setFailure] = useState<'unavailable' | 'error' | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    setFailure(null)
    getMistakes()
      .then((data) => {
        if (!alive) return
        setList(data)
        track('mistakes_view', { open: data.total })
      })
      .catch((e) => {
        if (!alive) return
        setFailure((e as CbtError)?.code === 'unavailable' ? 'unavailable' : 'error')
      })
    return () => {
      alive = false
    }
  }, [attempt])

  const blocked = list?.remainingToday === 0
  const nameOf = (code: string, fallback: string) => {
    const subject = getSubjectByCode(code)
    return subject ? subjectName(subject, exam) : fallback
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 4 } }}>
      <Typography variant="h4" component="h1" className="font-display" sx={{ fontWeight: 700 }}>
        My mistakes
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3, maxWidth: 620 }}>
        Questions you got wrong in practice or in a mock and have not yet got right. Answer one correctly in a drill and it comes off this list.
      </Typography>

      {failure === 'unavailable' && (
        <Alert severity="info">Your mistakes list is not switched on yet. Please check back soon.</Alert>
      )}
      {failure === 'error' && (
        <Alert
          severity="warning"
          role="alert"
          action={
            <Button color="inherit" size="small" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </Button>
          }
        >
          We couldn&apos;t load your mistakes. Check your connection and try again.
        </Alert>
      )}
      {!list && !failure && (
        <Typography role="status" color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>
          Loading your mistakes…
        </Typography>
      )}

      {list && list.total === 0 && (
        <Card>
          <CardContent sx={{ p: 4, textAlign: 'center' }}>
            <CheckCircle sx={{ fontSize: 44, color: 'success.main' }} />
            <Typography variant="h6" component="h2" className="font-display" sx={{ mt: 1 }}>
              Nothing to fix right now
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2.5 }}>
              When you get a question wrong in practice or a mock, it is kept here until you get it right.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Button component={Link} to="/practice" variant="contained">
                Practise
              </Button>
              <Button component={Link} to="/mock" variant="outlined">
                Take a mock
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}

      {list && list.total > 0 && (
        <>
          <Card sx={{ mb: 3 }}>
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2.5, flexWrap: 'wrap' }}>
              <Box sx={{ flex: '1 1 240px' }}>
                <Typography className="font-display" sx={{ fontSize: 44, fontWeight: 700, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                  {list.total}
                </Typography>
                <Typography color="text.secondary" fontWeight={600}>
                  {list.total === 1 ? 'question to put right' : 'questions to put right'}
                </Typography>
              </Box>
              <Button
                component={Link}
                to="/practice?mistakes=1"
                variant="contained"
                size="large"
                onClick={() => track('mistakes_retry', { scope: 'all', open: list.total })}
                startIcon={<Replay />}
                disabled={blocked}
              >
                {list.total > 10 ? 'Drill 10 now' : `Drill ${list.total === 1 ? 'it' : `all ${list.total}`} now`}
              </Button>
            </CardContent>
          </Card>

          {blocked && (
            <Alert
              severity="warning"
              sx={{ mb: 3 }}
              action={
                <Button color="inherit" size="small" component={Link} to="/upgrade">
                  Upgrade
                </Button>
              }
            >
              You have used today&apos;s free practice questions. Drills unlock again at midnight — or upgrade for unlimited practice.
            </Alert>
          )}

          {list.subjects.length > 1 && (
            <>
              <Typography variant="h6" component="h2" className="font-display" sx={{ mb: 1.5 }}>
                By subject
              </Typography>
              <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, mb: 3 }}>
                {list.subjects.map((s) => {
                  const style = subjectStyle(getSubjectByCode(s.code)?.id)
                  return (
                    <Card key={s.code}>
                      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 }, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box sx={{ width: 40, height: 40, borderRadius: 2, background: style.tint, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                          <Typography className="font-display" fontWeight={800} color={style.ink}>
                            {s.count}
                          </Typography>
                        </Box>
                        <Typography fontWeight={700} sx={{ flex: 1, minWidth: 0 }} noWrap>
                          {nameOf(s.code, s.name)}
                        </Typography>
                        <Button
                          component={Link}
                          to={`/practice?mistakes=1&subject=${encodeURIComponent(s.code.toLowerCase())}`}
                          size="small"
                          onClick={() => track('mistakes_retry', { scope: s.code.toLowerCase() })}
                          variant="outlined"
                          disabled={blocked}
                          aria-label={`Drill ${nameOf(s.code, s.name)} mistakes`}
                        >
                          Drill
                        </Button>
                      </CardContent>
                    </Card>
                  )
                })}
              </Box>
            </>
          )}

          <Typography variant="h6" component="h2" className="font-display" sx={{ mb: 1.5 }}>
            {list.total > list.items.length ? `Most recent ${list.items.length}` : 'All of them'}
          </Typography>
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1.5 }}>
            {list.items.map((item) => (
              <Card component="li" key={item.bankCode}>
                <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                    <Chip size="small" label={nameOf(item.subjectCode, item.subjectName)} sx={{ fontWeight: 700 }} />
                    {item.topic && <Chip size="small" variant="outlined" label={item.topic} />}
                    {item.timesWrong > 1 && (
                      <Chip size="small" color="warning" variant="outlined" label={`Wrong ${item.timesWrong} times`} sx={{ fontWeight: 700 }} />
                    )}
                  </Box>
                  <Typography
                    sx={{
                      fontWeight: 600,
                      lineHeight: 1.6,
                      overflowWrap: 'anywhere',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {item.stem}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.8 }}>
                    Last missed {ago(item.lastWrongAt)} · in {item.source === 'mock' ? 'a mock' : 'practice'}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Box>
        </>
      )}
    </Container>
  )
}
