import type { CSSProperties } from 'react'

// Shared inline styles for the public catalogue pages. These pages render inside the light
// app Shell (#f6f8fc), so every colour here is chosen for WCAG AA contrast on that surface.
export const page: CSSProperties = { maxWidth: 960, margin: '0 auto', padding: '40px 20px 56px', color: '#0f172a' }
export const narrow: CSSProperties = { ...page, maxWidth: 800 }
export const h1: CSSProperties = {
  fontFamily: 'var(--font-fraunces), Georgia, serif',
  fontSize: 'clamp(30px, 6vw, 40px)',
  lineHeight: 1.15,
  margin: '8px 0 12px',
}
export const lead: CSSProperties = { color: '#334155', lineHeight: 1.7, maxWidth: 680, fontSize: 17 }
export const muted: CSSProperties = { color: '#526079', fontSize: 14 }
export const crumbs: CSSProperties = { ...muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0, fontWeight: 600 }
export const link: CSSProperties = { color: '#1d4ed8', textDecoration: 'none', fontWeight: 600 }
export const pillList: CSSProperties = { listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexWrap: 'wrap', gap: 10 }
export const pill: CSSProperties = {
  display: 'inline-block',
  padding: '9px 15px',
  borderRadius: 999,
  border: '1px solid #cbd5e1',
  background: '#ffffff',
  color: '#0f172a',
  fontSize: 14,
  fontWeight: 500,
  textDecoration: 'none',
}
export const cta: CSSProperties = {
  ...pill,
  background: '#1d4ed8',
  borderColor: '#1d4ed8',
  color: '#ffffff',
  fontWeight: 700,
  padding: '11px 20px',
}
export const card: CSSProperties = {
  display: 'block',
  height: '100%',
  boxSizing: 'border-box',
  padding: '18px 20px',
  borderRadius: 16,
  border: '1px solid #dbe2ee',
  background: '#ffffff',
  color: '#0f172a',
  textDecoration: 'none',
  boxShadow: '0 1px 2px rgba(15,23,42,.04)',
}
export const grid: CSSProperties = {
  listStyle: 'none',
  padding: 0,
  margin: 0,
  display: 'grid',
  gap: 14,
  gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
}
export const h2: CSSProperties = { fontSize: 22, margin: '0 0 12px' }
export const section: CSSProperties = { marginTop: 40 }
export const prose: CSSProperties = { color: '#334155', lineHeight: 1.7, maxWidth: 720, fontSize: 16, margin: '0 0 12px' }
export const facts: CSSProperties = { margin: 0, display: 'grid', gap: 10, maxWidth: 720 }
export const factRow: CSSProperties = { ...card, padding: '12px 16px', display: 'grid', gap: 2, boxShadow: 'none' }
export const factLabel: CSSProperties = { ...muted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: 12 }
export const factValue: CSSProperties = { margin: 0, fontSize: 16, lineHeight: 1.55 }
export const question: CSSProperties = { fontSize: 17, margin: '20px 0 6px' }
