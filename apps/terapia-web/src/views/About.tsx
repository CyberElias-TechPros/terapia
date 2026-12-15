'use client'

import Link from 'next/link'
import { Button, Typography } from '@mui/material'
import { H2, Prose } from './Prose'
import { ALL_REVIEWED } from '../lib/content'

export default function About() {
  return (
    <Prose
      eyebrow="About"
      title="What Terapia is, and what it is not"
      lead="Terapia is a self-paced place to learn and practise skills from Cognitive Behavioural Therapy (CBT). It is for adults who want to understand their own patterns of thinking and acting."
    >
      <H2>What you can do here</H2>
      <ul>
        <li>Read short lessons on how thoughts, feelings and actions connect.</li>
        <li>Work through a thought record when one thought keeps upsetting you.</li>
        <li>Use grounding and paced breathing when things feel too much.</li>
        <li>Check in with your mood and keep a journal, if you want to. Both are optional.</li>
      </ul>

      <H2>What Terapia is not</H2>
      <ul>
        <li>It is not therapy. Nobody reads what you write and nobody replies.</li>
        <li>It does not diagnose any condition and it gives no advice about medicine.</li>
        <li>It is not an emergency service. Nobody watches this app in real time.</li>
        <li>It is not designed for anyone under 18.</li>
      </ul>

      <H2>How the lessons are written</H2>
      {ALL_REVIEWED ? (
        <Typography>Every lesson and exercise has been reviewed by a qualified clinician before it was published.</Typography>
      ) : (
        <Typography>
          The lessons follow standard, widely taught CBT self-help material. <strong>They are drafts. A qualified clinician has not reviewed them yet.</strong> Terapia will not be opened to the
          public until that review is done, and each lesson will then name its reviewer.
        </Typography>
      )}

      <H2>When self-help is not enough</H2>
      <Typography>
        Please speak to a doctor or a mental health professional if your mood stays very low for two weeks or more, if daily life is getting harder to manage, or if you have thoughts of harming
        yourself. If you are in danger now, use crisis support.
      </Typography>
      <Button component={Link} href="/crisis" variant="outlined" sx={{ mt: 1 }}>
        Open crisis support
      </Button>

      <H2>No pressure</H2>
      <Typography>
        There are no streaks, no scores and no reminders that make you feel guilty. Finishing a lesson is not the same as feeling better, and taking a break is not failing. Use what helps and
        leave the rest.
      </Typography>
    </Prose>
  )
}
