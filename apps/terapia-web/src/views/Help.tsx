'use client'

import Link from 'next/link'
import { Button, Typography } from '@mui/material'
import { H2, Prose } from './Prose'

export default function Help() {
  return (
    <Prose eyebrow="Help" title="How to use Terapia" lead="Short answers to the questions people ask most. Nobody reads what you write here, so this page cannot answer a question about your own situation.">
      <H2>Where to start</H2>
      <Typography>
        Read the first lesson, which takes about four minutes. After that there is no set order. When one thought keeps upsetting you, try a thought record. When everything feels too much, use
        grounding or breathing. When a worry points at something practical, use problem solving or plan one small step.
      </Typography>

      <H2>Where your notes are</H2>
      <Typography>
        Only in this browser, on this device. There is no account and nothing is sent to us. That means we cannot read your notes, and we cannot get them back if they are lost. Clearing the
        browser&rsquo;s data removes them.
      </Typography>

      <H2>Keeping a copy, and moving to another phone</H2>
      <ul>
        <li>In Settings, choose &ldquo;Download my data&rdquo;. You get one file with everything in it. Keep it somewhere private: it is not locked.</li>
        <li>On the other phone or browser, open Terapia, go through the welcome steps, then choose &ldquo;Restore from a file&rdquo; in Settings.</li>
        <li>Restoring adds what is in the file. It does not remove anything already there.</li>
        <li>
          Notes also belong to the web address they were written at. If you first used Terapia at an older address, your notes are still there: download them there and restore them here.
        </li>
      </ul>

      <H2>Using Terapia without a connection</H2>
      <Typography>
        After your first visit, Terapia keeps a copy of its own pages on your device. Lessons, exercises, your notes and crisis support then open with no data and no network. Phone calls from the
        crisis page still need a phone signal.
      </Typography>

      <H2>Putting Terapia on your home screen</H2>
      <ul>
        <li>
          <strong>Android, in Chrome:</strong> open the menu (three dots) and choose &ldquo;Add to Home screen&rdquo; or &ldquo;Install app&rdquo;.
        </li>
        <li>
          <strong>iPhone, in Safari:</strong> tap the Share button and choose &ldquo;Add to Home Screen&rdquo;.
        </li>
      </ul>
      <Typography>It then opens like any other app. Your notes are still kept only on the device.</Typography>

      <H2>The passcode lock</H2>
      <Typography>
        On a phone that other people use, you can put a passcode on your notes in Settings. They are then sealed, and Terapia asks for the passcode each time it is opened. Crisis support,
        grounding and breathing never ask for it.
      </Typography>
      <Typography>
        <strong>If you forget the passcode, the notes cannot be opened by anyone.</strong> It is never sent to us, so we cannot reset it. The only way forward is to delete everything on the device
        and start again. A longer passcode protects you better than a short one.
      </Typography>

      <H2>If something is not working</H2>
      <ul>
        <li>Close Terapia and open it again. If you have a connection, this also brings in the newest version.</li>
        <li>If a notice says the browser is not saving, you are probably in a private window. Open Terapia in an ordinary window.</li>
        <li>If a page says it is not saved on this device yet, open it once while you have a connection.</li>
      </ul>

      <H2>When you need more than an app</H2>
      <Typography>
        Terapia is self-help. Please speak to a doctor or a mental health professional if your mood stays very low for two weeks or more, if daily life is getting harder to manage, or if you
        have thoughts of harming yourself. A general hospital, a teaching hospital or a doctor you already know is a good place to start. If you are in danger now, use crisis support.
      </Typography>
      <Button component={Link} href="/crisis" variant="outlined" sx={{ mt: 1 }}>
        Open crisis support
      </Button>

      <H2>Contacting us</H2>
      <Typography>
        Terapia does not have a contact address yet. When it does, it will be shown here. Please do not wait for one if you need help: use crisis support, or speak to someone you trust.
      </Typography>
    </Prose>
  )
}
