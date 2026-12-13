import { Box, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { FONT_DISPLAY } from '../theme'

interface ScoreRingProps {
  value: number // 0..max
  max: number
  size?: number
  strokeWidth?: number
  gradientFrom?: string
  gradientTo?: string
  label?: string
  sublabel?: string
  durationMs?: number
  /** Light text and track, for a ring that sits on a dark background. */
  onDark?: boolean
}

/** Animated SVG progress ring with count-up centre value. */
export default function ScoreRing({
  value,
  max,
  size = 170,
  strokeWidth = 14,
  gradientFrom = '#2563eb',
  gradientTo = '#4f46e5',
  label,
  sublabel,
  durationMs = 900,
  onDark = false,
}: ScoreRingProps) {
  const [shown, setShown] = useState(0)
  const pct = max > 0 ? Math.min(1, value / max) : 0
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius

  useEffect(() => {
    let raf = 0
    const start = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / durationMs)
      const eased = 1 - Math.pow(1 - p, 3) // ease-out cubic
      setShown(value * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, durationMs])

  const display = Math.round(shown)

  return (
    <Box sx={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id={`ring-${gradientFrom}-${gradientTo}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={gradientFrom} />
            <stop offset="100%" stopColor={gradientTo} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={onDark ? 'rgba(255,255,255,.18)' : '#e2e8f0'} strokeWidth={strokeWidth} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#ring-${gradientFrom}-${gradientTo})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct * (shown / (value || 1)))}
          style={{ transition: 'stroke-dashoffset .3s linear' }}
        />
      </svg>
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Typography
          sx={{
            fontFamily: FONT_DISPLAY,
            fontWeight: 700,
            fontSize: size * 0.26,
            lineHeight: 1,
            color: onDark ? '#ffffff' : 'text.primary',
          }}
        >
          {display}
          <Box component="span" sx={{ fontSize: size * 0.14, color: onDark ? '#cbd5e1' : 'text.secondary', fontWeight: 600 }}>
            /{max}
          </Box>
        </Typography>
        {label && (
          <Typography variant="caption" sx={{ color: onDark ? '#cbd5e1' : 'text.secondary', fontWeight: 700, letterSpacing: 1, mt: 0.5 }}>
            {label.toUpperCase()}
          </Typography>
        )}
        {sublabel && (
          <Typography variant="caption" sx={{ color: onDark ? '#cbd5e1' : 'text.secondary' }}>
            {sublabel}
          </Typography>
        )}
      </Box>
    </Box>
  )
}
