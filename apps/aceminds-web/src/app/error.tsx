'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { captureError } from '../lib/monitoring'

// Route-level error boundary: a crash in one screen shows this instead of a blank page.
// Exam answers are autosaved (locally and on the server), so "Try again" is safe mid-mock.
export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    captureError(error, { boundary: 'route', digest: error.digest ?? null })
  }, [error])

  return (
    <div role="alert" style={{ maxWidth: 520, margin: '0 auto', padding: '72px 20px', textAlign: 'center', color: '#0f172a' }}>
      <h1 style={{ fontSize: 28, margin: '0 0 12px' }}>Something went wrong</h1>
      <p style={{ color: '#334155', lineHeight: 1.7, margin: '0 0 24px' }}>
        This screen hit a problem. Your saved answers and progress are safe. Try again — if it keeps
        happening, check your connection or come back in a few minutes.
      </p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={reset}
          style={{
            font: 'inherit',
            fontWeight: 700,
            color: '#fff',
            background: '#1d4ed8',
            border: 0,
            borderRadius: 999,
            padding: '12px 22px',
            minHeight: 44,
            cursor: 'pointer',
          }}
        >
          Try again
        </button>
        <Link
          href="/"
          style={{
            fontWeight: 600,
            color: '#0f172a',
            border: '1px solid #cbd5e1',
            borderRadius: 999,
            padding: '11px 22px',
            minHeight: 44,
            boxSizing: 'border-box',
            textDecoration: 'none',
            background: '#fff',
          }}
        >
          Go to home
        </Link>
      </div>
    </div>
  )
}
