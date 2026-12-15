'use client'

/** The last resort: shown when the frame around every page fails. Plain HTML, no app code. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const text = { fontFamily: 'system-ui, sans-serif', fontSize: '1.0625rem', lineHeight: 1.65 } as const
  return (
    <html lang="en-NG">
      <body style={{ margin: 0, background: '#F8FAF6', color: '#191C1A' }}>
        <main id="main" style={{ maxWidth: 640, margin: '0 auto', padding: '56px 20px' }}>
          <h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 600, fontSize: '1.75rem', margin: 0 }}>Terapia could not open</h1>
          <p style={{ ...text, color: '#404943' }}>The fault is in Terapia, not in anything you did. Your notes are kept on this device and have not been removed.</p>
          <p>
            <button type="button" onClick={reset} style={{ ...text, fontWeight: 700, minHeight: 48, padding: '0 20px', borderRadius: 12, background: '#0F5238', color: '#FFFFFF', border: '1px solid #0F5238', cursor: 'pointer' }}>
              Try again
            </button>
          </p>
          <p style={text}>
            If you need help now: <a href="/crisis">crisis support</a>. In Nigeria you can also call <a href="tel:112">112</a>.
          </p>
        </main>
      </body>
    </html>
  )
}
