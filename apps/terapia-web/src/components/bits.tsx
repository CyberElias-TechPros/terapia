'use client'

import { Box, Chip, Slider, Typography } from '@mui/material'
import LockOutlined from '@mui/icons-material/LockOutlined'
import { mono, tokens } from '../theme'

/** The reassurance shown wherever a person writes something private. */
export function PrivateNote({ children }: { children?: React.ReactNode }) {
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, px: 1.5, py: 0.5, borderRadius: 9999, bgcolor: tokens.secondaryContainer, color: tokens.onSecondaryContainer }}>
      <LockOutlined sx={{ fontSize: 16 }} />
      <Typography variant="caption" sx={{ fontWeight: 700 }}>
        {children ?? 'Stays on this device. Nobody else can read it.'}
      </Typography>
    </Box>
  )
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="overline" component="p" sx={{ color: 'text.secondary', m: 0 }}>
      {children}
    </Typography>
  )
}

/** Chips that work as toggle buttons. `multiple` lets several be chosen. */
export function ChipPicker({
  label,
  options,
  value,
  onChange,
  multiple = false,
}: {
  label: string
  options: string[]
  value: string[]
  onChange: (next: string[]) => void
  multiple?: boolean
}) {
  const toggle = (option: string) => {
    const chosen = value.includes(option)
    if (multiple) onChange(chosen ? value.filter((v) => v !== option) : [...value, option])
    else onChange(chosen ? [] : [option])
  }
  return (
    <Box role="group" aria-label={label} sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
      {options.map((option) => {
        const chosen = value.includes(option)
        return (
          <Chip
            key={option}
            label={option}
            component="button"
            type="button"
            clickable
            aria-pressed={chosen}
            onClick={() => toggle(option)}
            variant={chosen ? 'filled' : 'outlined'}
            sx={{
              border: `1px solid ${chosen ? tokens.primary : tokens.outline}`,
              bgcolor: chosen ? tokens.primary : tokens.surfaceLowest,
              color: chosen ? '#FFFFFF' : 'text.primary',
              '&:hover': { bgcolor: chosen ? tokens.primaryContainer : tokens.surfaceLow },
              '&.MuiChip-clickable:focus-visible': { bgcolor: chosen ? tokens.primaryContainer : tokens.surfaceLow },
              px: 0.5,
            }}
          />
        )
      })}
    </Box>
  )
}

/** A 0 to 10 scale. Works with touch, mouse and the arrow keys. */
export function Scale({
  label,
  value,
  onChange,
  low = 'Barely there',
  high = 'As strong as it gets',
}: {
  label: string
  value: number
  onChange: (next: number) => void
  low?: string
  high?: string
}) {
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 2 }}>
        <Typography component="p" sx={{ fontWeight: 700 }}>
          {label}
        </Typography>
        <Typography component="p" aria-hidden sx={{ fontFamily: mono, fontWeight: 500, color: tokens.primary, whiteSpace: 'nowrap' }}>
          {value} / 10
        </Typography>
      </Box>
      <Box sx={{ px: 1.5, pt: 1 }}>
        <Slider
          value={value}
          onChange={(_, v) => onChange(v as number)}
          min={0}
          max={10}
          step={1}
          marks
          aria-label={label}
          getAriaValueText={(v) => `${v} out of 10`}
          sx={{ height: 8, '& .MuiSlider-thumb': { width: 28, height: 28 }, '& .MuiSlider-mark': { opacity: 0.4 } }}
        />
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
        <Typography variant="caption" color="text.secondary">
          0 · {low}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'right' }}>
          10 · {high}
        </Typography>
      </Box>
    </Box>
  )
}

const DAY = new Intl.DateTimeFormat('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })
const TIME = new Intl.DateTimeFormat('en-NG', { hour: 'numeric', minute: '2-digit' })

export function whenText(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const today = new Date()
  const sameDay = d.toDateString() === today.toDateString()
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1).toDateString() === d.toDateString()
  const day = sameDay ? 'Today' : yesterday ? 'Yesterday' : DAY.format(d)
  return `${day}, ${TIME.format(d)}`
}
