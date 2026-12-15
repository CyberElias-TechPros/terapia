'use client'

import { useEffect } from 'react'

/**
 * Shown when a screen fails. The fault is not sent anywhere: Terapia has no error reporter,
 * because a report could carry part of a private note. The page is plain HTML so that it
 * still shows when the fault is in the app's own components.
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // For the person, or someone helping them, to see in the browser's own console.
    console.error(error)
  }, [error])

  const text = { fontFamily: 'var(--font-body), system-ui, sans-serif', fontSize: '1.0625rem', lineHeight: 1.65 } as const
  const button = { ...text, fontWeight: 700, minHeight: 48, padding: '0 20px', borderRadius: 12, cursor: 'pointer' } as const
  return (
    <main id="main" style={{ maxWidth: 640, margin: '0 auto', padding: '56px 20px' }}>
      <h1 style={{ fontFamily: 'var(--font-heading), Georgia, serif', fontWeight: 600, fontSize: '1.75rem', margin: 0 }}>Something went wrong on this screen</h1>
      <p style={{ ...text, color: '#404943' }}>
        The fault is in Terapia, not in anything you did. Your notes are kept on this device and have not been removed. Nothing about this was sent to anyone.
      </p>
      <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button type="button" onClick={reset} style={{ ...button, background: '#0F5238', color: '#FFFFFF', border: '1px solid #0F5238' }}>
          Try again
        </button>
        <a href="/today" style={{ ...button, display: 'inline-flex', alignItems: 'center', background: '#FFFFFF', color: '#191C1A', border: '1px solid #707973', textDecoration: 'none' }}>
          Go to Today
        </a>
      </p>
      <p style={text}>
        If you need help now: <a href="/crisis">crisis support</a>.
      </p>
    </main>
  )
}
