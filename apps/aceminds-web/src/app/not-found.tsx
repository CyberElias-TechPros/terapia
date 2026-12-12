import Link from 'next/link'

export default function NotFound() {
  return (
    <div
      style={{
        maxWidth: 640,
        margin: '0 auto',
        padding: '96px 24px',
        textAlign: 'center',
        fontFamily: 'var(--font-dm-sans), system-ui, sans-serif',
      }}
    >
      <p
        style={{
          fontSize: 72,
          fontWeight: 900,
          margin: 0,
          background: 'linear-gradient(120deg, #38bdf8, #a78bfa, #f472b6)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        }}
      >
        404
      </p>
      <h1 style={{ fontSize: 24, margin: '16px 0 8px' }}>Page not found</h1>
      <p style={{ color: '#9aa3c7', marginBottom: 32 }}>
        The page you are looking for doesn’t exist or may have moved.
      </p>
      <Link
        href="/"
        style={{
          display: 'inline-block',
          padding: '12px 28px',
          borderRadius: 12,
          background: '#2357d3',
          color: '#fff',
          fontWeight: 700,
          textDecoration: 'none',
        }}
      >
        Back to home
      </Link>
    </div>
  )
}
