import type { SvgIconComponent } from '@mui/icons-material'
import AccountBalance from '@mui/icons-material/AccountBalance'
import AquaDrop from '@mui/icons-material/WaterDrop'
import Chat from '@mui/icons-material/Chat'
import Forest from '@mui/icons-material/Forest'
import Functions from '@mui/icons-material/Functions'
import Gavel from '@mui/icons-material/Gavel'
import Lightbulb from '@mui/icons-material/Lightbulb'
import MenuBook from '@mui/icons-material/MenuBook'
import Science from '@mui/icons-material/Science'
import ShowChart from '@mui/icons-material/ShowChart'
import Spa from '@mui/icons-material/Spa'
import Speed from '@mui/icons-material/Speed'
import Timeline from '@mui/icons-material/Timeline'

export interface SubjectStyle {
  icon: SvgIconComponent
  gradient: string
  tint: string // light background for chips/badges
  ink: string // strong text colour on tint
}

/** Per-subject visual identity for cards, badges and chips. */
export const SUBJECT_STYLES: Record<string, SubjectStyle> = {
  eng: { icon: Chat, gradient: 'linear-gradient(135deg, #2563eb, #38bdf8)', tint: '#dbeafe', ink: '#1d4ed8' },
  math: { icon: Functions, gradient: 'linear-gradient(135deg, #4f46e5, #818cf8)', tint: '#e0e7ff', ink: '#4338ca' },
  phy: { icon: Speed, gradient: 'linear-gradient(135deg, #0ea5e9, #6366f1)', tint: '#e0f2fe', ink: '#0369a1' },
  che: { icon: Science, gradient: 'linear-gradient(135deg, #7c3aed, #c084fc)', tint: '#ede9fe', ink: '#6d28d9' },
  bio: { icon: Spa, gradient: 'linear-gradient(135deg, #059669, #34d399)', tint: '#d1fae5', ink: '#047857' },
  eco: { icon: ShowChart, gradient: 'linear-gradient(135deg, #d97706, #fbbf24)', tint: '#fef3c7', ink: '#b45309' },
  gov: { icon: Gavel, gradient: 'linear-gradient(135deg, #e11d48, #fb7185)', tint: '#ffe4e6', ink: '#be123c' },
  lit: { icon: MenuBook, gradient: 'linear-gradient(135deg, #db2777, #f472b6)', tint: '#fce7f3', ink: '#be185d' },
}

export const DEFAULT_SUBJECT_STYLE: SubjectStyle = {
  icon: MenuBook,
  gradient: 'linear-gradient(135deg, #2563eb, #4f46e5)',
  tint: '#dbeafe',
  ink: '#1d4ed8',
}

export function subjectStyle(subjectId: string | null | undefined): SubjectStyle {
  return (subjectId && SUBJECT_STYLES[subjectId]) || DEFAULT_SUBJECT_STYLE
}

/** Reusable decorative icons. */
export const ICONS = {
  lightbulb: Lightbulb,
  book: MenuBook,
  chart: Timeline,
  bank: AccountBalance,
  leaf: Forest,
  drop: AquaDrop,
} as const

export interface FeatureDef {
  key: string
  icon: SvgIconComponent
  title: string
  body: string
  image: string
}

/** Fire celebratory confetti (guarded for reduced motion). */
export async function celebrate(perfect = false): Promise<void> {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const confetti = (await import('canvas-confetti')).default
  const base = { zIndex: 9999, disableForReducedMotion: true, scalar: 1.1 }
  confetti({ ...base, particleCount: perfect ? 160 : 90, spread: 75, origin: { y: 0.6 } })
  if (perfect) {
    setTimeout(() => confetti({ ...base, particleCount: 60, angle: 60, spread: 55, origin: { x: 0 } }), 250)
    setTimeout(() => confetti({ ...base, particleCount: 60, angle: 120, spread: 55, origin: { x: 1 } }), 400)
  }
}


