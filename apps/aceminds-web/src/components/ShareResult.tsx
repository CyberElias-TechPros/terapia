'use client'

// "Share my score": the phone's own share sheet where there is one (WhatsApp, SMS …),
// otherwise the text is copied. The message carries the score and a link to the site —
// never a name, an email or a link to the learner's own result.
import { useState } from 'react'
import { Button, Snackbar } from '@mui/material'
import IosShare from '@mui/icons-material/IosShare'
import { track } from '../lib/analytics'
import { SITE_URL } from '../lib/site'

/** The words that are shared. Exported for tests. */
export function shareText(what: string, headline: string): string {
  return `I scored ${headline} on ${what} on AceMinds. Practise free for JAMB, WAEC and NECO: ${SITE_URL}/`
}

export default function ShareResult({ what, headline }: { what: string; headline: string }) {
  const [note, setNote] = useState('')
  const text = shareText(what, headline)

  async function share() {
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ text })
        track('result_shared', { how: 'sheet' })
        return
      }
    } catch (e) {
      // The learner closed the share sheet: nothing to do.
      if ((e as Error)?.name === 'AbortError') return
    }
    try {
      await navigator.clipboard.writeText(text)
      setNote('Copied. Paste it into WhatsApp or a message.')
      track('result_shared', { how: 'copy' })
    } catch {
      setNote('Could not copy on this device.')
    }
  }

  return (
    <>
      <Button variant="outlined" startIcon={<IosShare />} onClick={() => void share()}>
        Share my score
      </Button>
      <Snackbar open={Boolean(note)} autoHideDuration={3500} onClose={() => setNote('')} message={note} />
    </>
  )
}
