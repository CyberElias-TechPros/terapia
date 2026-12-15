import Link from 'next/link'

export default function NotFound() {
  return (
    <main id="main" style={{ maxWidth: 640, margin: '0 auto', padding: '56px 20px' }}>
      <h1 style={{ fontFamily: 'var(--font-heading), Georgia, serif', fontWeight: 600, fontSize: '1.75rem', margin: 0 }}>This page is not here</h1>
      <p style={{ fontFamily: 'var(--font-body), system-ui, sans-serif', fontSize: '1.0625rem', lineHeight: 1.65, color: '#404943' }}>
        The address may be mistyped, or the page may have moved. Nothing of yours has been lost.
      </p>
      <p style={{ fontFamily: 'var(--font-body), system-ui, sans-serif', fontSize: '1.0625rem', lineHeight: 1.65 }}>
        <Link href="/">Go to the start</Link> · <Link href="/crisis">Crisis support</Link>
      </p>
    </main>
  )
}
