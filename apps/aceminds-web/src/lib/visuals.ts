import type { SvgIconComponent } from '@mui/icons-material'
import AccountBalance from '@mui/icons-material/AccountBalance'
import AquaDrop from '@mui/icons-material/WaterDrop'
import Agriculture from '@mui/icons-material/Agriculture'
import AutoStories from '@mui/icons-material/AutoStories'
import Calculate from '@mui/icons-material/Calculate'
import Computer from '@mui/icons-material/Computer'
import FitnessCenter from '@mui/icons-material/FitnessCenter'
import Groups from '@mui/icons-material/Groups'
import HistoryEdu from '@mui/icons-material/HistoryEdu'
import Home from '@mui/icons-material/Home'
import MusicNote from '@mui/icons-material/MusicNote'
import Palette from '@mui/icons-material/Palette'
import Public from '@mui/icons-material/Public'
import School from '@mui/icons-material/School'
import Security from '@mui/icons-material/Security'
import Storefront from '@mui/icons-material/Storefront'
import Translate from '@mui/icons-material/Translate'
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
  // commercial
  acc: { icon: Calculate, gradient: 'linear-gradient(135deg, #0f766e, #2dd4bf)', tint: '#ccfbf1', ink: '#0f766e' },
  com: { icon: Storefront, gradient: 'linear-gradient(135deg, #b45309, #f59e0b)', tint: '#fef3c7', ink: '#92400e' },
  // sciences & technical
  agr: { icon: Agriculture, gradient: 'linear-gradient(135deg, #4d7c0f, #a3e635)', tint: '#ecfccb', ink: '#3f6212' },
  cst: { icon: Computer, gradient: 'linear-gradient(135deg, #0e7490, #22d3ee)', tint: '#cffafe', ink: '#0e7490' },
  geo: { icon: Public, gradient: 'linear-gradient(135deg, #047857, #38bdf8)', tint: '#d1fae5', ink: '#065f46' },
  phe: { icon: FitnessCenter, gradient: 'linear-gradient(135deg, #c2410c, #fb923c)', tint: '#ffedd5', ink: '#9a3412' },
  hec: { icon: Home, gradient: 'linear-gradient(135deg, #be185d, #fda4af)', tint: '#ffe4e6', ink: '#9d174d' },
  // arts & social science
  his: { icon: HistoryEdu, gradient: 'linear-gradient(135deg, #78350f, #d97706)', tint: '#fef3c7', ink: '#78350f' },
  civ: { icon: Groups, gradient: 'linear-gradient(135deg, #1d4ed8, #60a5fa)', tint: '#dbeafe', ink: '#1e40af' },
  ins: { icon: Security, gradient: 'linear-gradient(135deg, #334155, #94a3b8)', tint: '#e2e8f0', ink: '#334155' },
  crk: { icon: AutoStories, gradient: 'linear-gradient(135deg, #6d28d9, #a78bfa)', tint: '#ede9fe', ink: '#5b21b6' },
  isl: { icon: AutoStories, gradient: 'linear-gradient(135deg, #047857, #6ee7b7)', tint: '#d1fae5', ink: '#065f46' },
  art: { icon: Palette, gradient: 'linear-gradient(135deg, #c026d3, #f0abfc)', tint: '#fae8ff', ink: '#a21caf' },
  mus: { icon: MusicNote, gradient: 'linear-gradient(135deg, #9333ea, #f472b6)', tint: '#f3e8ff', ink: '#7e22ce' },
  // languages
  fre: { icon: Translate, gradient: 'linear-gradient(135deg, #1e40af, #f87171)', tint: '#dbeafe', ink: '#1e40af' },
  ara: { icon: Translate, gradient: 'linear-gradient(135deg, #166534, #86efac)', tint: '#dcfce7', ink: '#166534' },
  hau: { icon: Translate, gradient: 'linear-gradient(135deg, #0369a1, #7dd3fc)', tint: '#e0f2fe', ink: '#075985' },
  igb: { icon: Translate, gradient: 'linear-gradient(135deg, #b91c1c, #fca5a5)', tint: '#fee2e2', ink: '#991b1b' },
  yor: { icon: Translate, gradient: 'linear-gradient(135deg, #a16207, #fde047)', tint: '#fef9c3', ink: '#854d0e' },
  // Post-UTME screening
  putme: { icon: School, gradient: 'linear-gradient(135deg, #111827, #4f46e5)', tint: '#e0e7ff', ink: '#3730a3' },
  // University courses
  gst: { icon: Lightbulb, gradient: 'linear-gradient(135deg, #0f766e, #4f46e5)', tint: '#ccfbf1', ink: '#115e59' },
  unc: { icon: AccountBalance, gradient: 'linear-gradient(135deg, #1e293b, #0ea5e9)', tint: '#e0f2fe', ink: '#075985' },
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


