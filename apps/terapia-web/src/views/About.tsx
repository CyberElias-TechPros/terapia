'use client'

import Link from 'next/link'
import { Button, Typography } from '@mui/material'
import { H2, Prose } from './Prose'
import { ALL_REVIEWED, BIBLE_VERSIONS } from '../lib/content'
import { TEACHING_VOICE } from '../lib/site'

export default function About() {
  return (
    <Prose
      eyebrow="About"
      title="What Terapia is, and what it is not"
      lead="Terapia is a self-paced, Christian place to learn and practise skills from Cognitive Behavioural Therapy (CBT), read alongside Scripture. It is for adults who want to understand their own patterns of thinking and acting."
    >
      <H2>What you can do here</H2>
      <ul>
        <li>Read short lessons on how thoughts, feelings and actions connect.</li>
        <li>Work through a thought record when one thought keeps upsetting you.</li>
        <li>Use grounding and paced breathing when things feel too much.</li>
        <li>Check in with your mood and keep a journal, if you want to. Both are optional.</li>
      </ul>

      <H2>Faith and Scripture</H2>
      <Typography>
        Terapia is Christian. Each lesson teaches one CBT skill and then reads a passage of Scripture beside it. You can read each passage in the King James Version, the New King James Version, the New International Version, the New Living Translation or
        The Message, and the app remembers the one you choose. The skills and the Scripture are meant to be used together.
      </Typography>
      <Typography sx={{ mt: 1.5 }}>
        The short reflection beside each passage is written in Terapia’s teaching voice. Its name is {TEACHING_VOICE}. It is a way of teaching, in writing: it does not read what you write and
        it does not reply.
      </Typography>
      <Typography sx={{ mt: 1.5 }}>
        Struggling with your thoughts or your mood does not mean your faith is weak. Faithful people in Scripture were weary, afraid and cast down too. Everyone is welcome here, and if a
        Scripture section is not what you need today, the skill still stands and you can move on.
      </Typography>

      <H2>Bible translations</H2>
      <Typography>The words of each passage are quoted exactly. Where The Message groups several verses together, the reference names the verses the words come from.</Typography>
      <ul>
        {BIBLE_VERSIONS.map((v) => (
          <li key={v.id}>
            <strong>{v.id}.</strong> {v.notice ?? `${v.name}. Public domain.`}
          </li>
        ))}
      </ul>

      <H2>What Terapia is not</H2>
      <ul>
        <li>It is not therapy. Nobody reads what you write and nobody replies.</li>
        <li>It is not a church, and it does not replace your pastor or your doctor.</li>
        <li>It does not diagnose any condition and it gives no advice about medicine.</li>
        <li>It is not an emergency service. Nobody watches this app in real time.</li>
        <li>It is not designed for anyone under 18.</li>
      </ul>

      <H2>How the lessons are written</H2>
      {ALL_REVIEWED ? (
        <Typography>Every lesson and exercise has been reviewed by a qualified clinician before it was published.</Typography>
      ) : (
        <Typography>
          The lessons follow standard, widely taught CBT self-help material, with a passage of Scripture chosen for each. <strong>They are drafts. A qualified clinician has not reviewed them yet.</strong> This is a preview. Every lesson stays
          marked as a draft until that review is done, and each lesson will then name its reviewer.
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
