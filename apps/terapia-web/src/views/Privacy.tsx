'use client'

import Link from 'next/link'
import { Button, Typography } from '@mui/material'
import { H2, Prose } from './Prose'

export default function Privacy() {
  return (
    <Prose eyebrow="Privacy" title="Your notes stay with you" lead="This page says plainly where what you write is kept, who can see it, and how to remove it.">
      <H2>Where your notes are kept</H2>
      <Typography>
        Everything you write in Terapia (thought records, small steps, problem solving, your plan, mood check-ins, journal entries and your settings) is kept only in this browser, on this device. It is not sent to us or to anyone else.
        There is no account.
      </Typography>

      <H2>What that means for you</H2>
      <ul>
        <li>We cannot read your notes, and we cannot get them back for you if they are lost.</li>
        <li>They will not appear on another phone or computer, or in another browser on this one.</li>
        <li>Clearing this browser&rsquo;s data, or using a private window, removes them.</li>
        <li>
          <strong>Anyone who can use this browser on this device can open them, unless you set a passcode.</strong> On a shared phone or computer, set one in Settings, or use &ldquo;Delete
          everything&rdquo; when you finish.
        </li>
      </ul>

      <H2>The passcode lock</H2>
      <Typography>
        You can seal your notes behind a passcode in Settings. They are then stored in a scrambled form that only the passcode opens, and Terapia asks for it each time it is opened. The passcode
        is never stored and never sent to us, so <strong>a forgotten passcode cannot be reset</strong>: the only way forward is to delete everything on the device.
      </Typography>
      <Typography>
        The lock keeps out someone who picks up your phone. With a short passcode it would not stop a person who has technical skill, a copy of the browser&rsquo;s files and time. A file made
        with &ldquo;Download my data&rdquo; is not locked.
      </Typography>

      <H2>What is kept on your device besides your notes</H2>
      <Typography>
        So that Terapia opens without a connection, your browser keeps a copy of the app&rsquo;s own pages: the lessons, the exercises and crisis support. That copy holds nothing you wrote.
        &ldquo;Delete everything&rdquo; removes it as well.
      </Typography>

      <H2>What we collect</H2>
      <Typography>
        Nothing about you or what you write. Terapia has no analytics, no adverts and no tracking scripts. The company that hosts this website keeps the usual technical record of page requests,
        such as an IP address and the time. That record never contains your notes.
      </Typography>

      <H2>Download or delete</H2>
      <Typography>
        In Settings you can download everything Terapia holds as a single file, put it back from that file later or on another device, and delete everything in one step. Deleting cannot be undone, because there is no copy anywhere else.
      </Typography>
      <Button component={Link} href="/settings" variant="outlined" sx={{ mt: 1 }}>
        Open Settings
      </Button>

      <H2>If this changes</H2>
      <Typography>
        A later version may offer an account so that your notes can follow you between devices. That would be your choice to switch on, and this page would be rewritten before it was offered.
        Your notes would never be shown to staff, sold, or used for adverts.
      </Typography>
    </Prose>
  )
}
