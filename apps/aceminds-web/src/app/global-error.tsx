'use client'

import { useEffect } from 'react'
import { captureError } from '../lib/monitoring'

// Last-resort boundary for a crash in the root layout itself. It replaces the whole document,
// so it cannot rely on the theme, fonts or Shell.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    captureError(error, { boundary: 'global', digest: error.digest ?? null })
  }, [error])

  return (
    <html lang="en-NG">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#f6f8fc', color: '#0f172a' }}>
        <div role="alert" style={{ maxWidth: 520, margin: '0 auto', padding: '96px 20px', textAlign: 'center' }}>
          <h1 style={{ fontSize: 28, margin: '0 0 12px' }}>AceMinds could not load</h1>
          <p style={{ color: '#334155', lineHeight: 1.7, margin: '0 0 24px' }}>
            Something went wrong while opening the app. Your saved answers and progress are safe.
          </p>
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
            Reload
          </button>
        </div>
      </body>
    </html>
  )
}
