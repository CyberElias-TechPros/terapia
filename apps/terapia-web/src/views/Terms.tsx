'use client'

import Link from 'next/link'
import { Link as MuiLink, Typography } from '@mui/material'
import { H2, Prose } from './Prose'

/**
 * Terms of use, in plain words. They describe what the app does today.
 * NO LAWYER HAS REVIEWED THIS PAGE (docs/16-terapia-roadmap.md, items 6 and 15). It names no
 * operator and no contact address because the owner has not supplied them. Change
 * TERMS_UPDATED when the wording changes.
 */
export const TERMS_UPDATED = '16 December 2026'

export default function Terms() {
  return (
    <Prose eyebrow="Terms of use" title="The terms for using Terapia" lead={`These are the terms you accept by using Terapia. They are written to be read. Last updated ${TERMS_UPDATED}.`}>
      <H2>1. What Terapia is</H2>
      <Typography>
        Terapia is educational self-help. It teaches skills from Cognitive Behavioural Therapy alongside Scripture. It is not therapy, counselling, medical care or a diagnosis, and it gives no
        advice about medicine. Nothing in it is advice about your own situation.
      </Typography>
      <Typography>
        <strong>Terapia is not an emergency service and nobody watches it.</strong> If you or someone else is in danger, use{' '}
        <MuiLink component={Link} href="/crisis">
          crisis support
        </MuiLink>{' '}
        or go to the nearest hospital.
      </Typography>

      <H2>2. Who may use it</H2>
      <Typography>Terapia is for adults. You must be 18 or older to use the private parts of the app.</Typography>

      <H2>3. The lessons</H2>
      <Typography>
        The lessons follow standard, widely taught CBT self-help material. A clinician has not reviewed them. They may contain mistakes, and they will not suit everyone. If an exercise makes
        you feel worse, stop, and speak to a professional if the feeling stays.
      </Typography>

      <H2>4. Your notes</H2>
      <ul>
        <li>What you write is kept only in your browser, on your device. It is not sent to us. The <MuiLink component={Link} href="/privacy">privacy page</MuiLink> says more.</li>
        <li>You are responsible for your device, for any copy of your notes that you download, and for your passcode if you set one.</li>
        <li>We cannot recover notes that are lost, and we cannot reset a forgotten passcode.</li>
      </ul>

      <H2>5. Using Terapia fairly</H2>
      <ul>
        <li>Use it for yourself. Do not copy the lessons to sell them or to present them as your own.</li>
        <li>Do not try to break it, overload it or use it to harm anyone.</li>
        <li>The Bible translations are quoted with their publishers&rsquo; notices, which are listed on the <MuiLink component={Link} href="/about">About page</MuiLink>. Those texts belong to their publishers.</li>
      </ul>

      <H2>6. Cost</H2>
      <Typography>Terapia is free to use. If any part of it is ever charged for, you will be told before you are asked to pay. Crisis support will always be free.</Typography>

      <H2>7. No promises</H2>
      <Typography>
        We work to keep Terapia accurate and available, but we cannot promise that it will always be available, that it is free of mistakes, or that it will help you. You use it by your own
        choice. As far as the law allows, we are not responsible for loss or harm that comes from using it or from being unable to use it. Nothing in these terms takes away a right that the
        law gives you and that cannot be given up.
      </Typography>

      <H2>8. Changes</H2>
      <Typography>
        Terapia may change, and so may these terms. The date at the top shows when they last changed. If a change affects what happens to your notes, the app will tell you before it takes
        effect.
      </Typography>

      <H2>9. Law</H2>
      <Typography>These terms are governed by the laws of the Federal Republic of Nigeria.</Typography>
    </Prose>
  )
}
