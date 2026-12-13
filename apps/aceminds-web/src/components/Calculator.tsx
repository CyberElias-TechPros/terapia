'use client'

import { Box, ButtonBase, IconButton, Paper, Typography } from '@mui/material'
import Close from '@mui/icons-material/Close'
import DragIndicator from '@mui/icons-material/DragIndicator'
import { useEffect, useReducer, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { CALC_START, calcKeyFor, calcReduce, type CalcKey } from '../lib/calculator'

const OP_SIGN = { '+': '+', '-': '−', '*': '×', '/': '÷' } as const

type Pad = { label: string; name: string; key: CalcKey; tone?: 'op' | 'equals' | 'muted' }

const PADS: Pad[] = [
  { label: 'C', name: 'Clear', key: { type: 'clear' }, tone: 'muted' },
  { label: '⌫', name: 'Delete last digit', key: { type: 'back' }, tone: 'muted' },
  { label: '√', name: 'Square root', key: { type: 'sqrt' }, tone: 'muted' },
  { label: '÷', name: 'Divide', key: { type: 'op', op: '/' }, tone: 'op' },
  ...['7', '8', '9'].map((d): Pad => ({ label: d, name: d, key: { type: 'digit', digit: d } })),
  { label: '×', name: 'Multiply', key: { type: 'op', op: '*' }, tone: 'op' },
  ...['4', '5', '6'].map((d): Pad => ({ label: d, name: d, key: { type: 'digit', digit: d } })),
  { label: '−', name: 'Subtract', key: { type: 'op', op: '-' }, tone: 'op' },
  ...['1', '2', '3'].map((d): Pad => ({ label: d, name: d, key: { type: 'digit', digit: d } })),
  { label: '+', name: 'Add', key: { type: 'op', op: '+' }, tone: 'op' },
  { label: '±', name: 'Change sign', key: { type: 'negate' }, tone: 'muted' },
  { label: '0', name: '0', key: { type: 'digit', digit: '0' } },
  { label: '.', name: 'Decimal point', key: { type: 'dot' } },
  { label: '=', name: 'Equals', key: { type: 'equals' }, tone: 'equals' },
]

/**
 * The on-screen calculator of the exam hall. It floats over the paper without blocking it,
 * and takes number keys from the keyboard while open (letters still answer the question).
 */
export default function Calculator({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [state, press] = useReducer(calcReduce, CALC_START)
  // The exam screen re-renders every second (the timer); keep one key listener throughout.
  const close = useRef(onClose)
  close.current = onClose

  // The panel can be dragged by its title bar, so it never has to sit on top of the question.
  const panel = useRef<HTMLDivElement | null>(null)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const drag = useRef<{ pointerId: number; startX: number; startY: number; fromX: number; fromY: number; minX: number; maxX: number; minY: number; maxY: number } | null>(null)

  function onDragStart(e: ReactPointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest('button') || !panel.current) return
    const box = panel.current.getBoundingClientRect()
    // Keep the whole panel on screen.
    drag.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      fromX: offset.x,
      fromY: offset.y,
      minX: offset.x - box.left,
      maxX: offset.x + (window.innerWidth - box.right),
      minY: offset.y - box.top,
      maxY: offset.y + (window.innerHeight - box.bottom),
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function onDragMove(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    setOffset({
      x: Math.min(d.maxX, Math.max(d.minX, d.fromX + e.clientX - d.startX)),
      y: Math.min(d.maxY, Math.max(d.minY, d.fromY + e.clientY - d.startY)),
    })
  }
  function onDragEnd(e: ReactPointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId === e.pointerId) drag.current = null
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return
      if (e.key === 'Escape') {
        close.current()
        return
      }
      const key = calcKeyFor(e.key)
      if (!key) return
      // Backspace would otherwise go "back" in some browsers; "/" opens quick find in Firefox.
      e.preventDefault()
      press(key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null

  return (
    <Paper
      ref={panel}
      role="dialog"
      aria-label="Calculator"
      elevation={0}
      style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      sx={{
        position: 'fixed',
        right: { xs: 8, sm: 20 },
        bottom: { xs: 8, sm: 20 },
        width: 244,
        zIndex: 1200,
        p: 1.5,
        borderRadius: '18px',
        border: '1px solid',
        borderColor: 'grey.300',
        boxShadow: '0 24px 60px -20px rgba(15,23,42,.45)',
        bgcolor: 'white',
      }}
    >
      <Box
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1, cursor: 'move', touchAction: 'none', userSelect: 'none' }}
      >
        <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 800, lineHeight: 1.6, display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <DragIndicator fontSize="small" titleAccess="Drag to move" sx={{ color: 'text.disabled' }} />
          Calculator
        </Typography>
        <IconButton size="small" onClick={onClose} aria-label="Close calculator">
          <Close fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ bgcolor: '#f1f5f9', border: '1px solid', borderColor: 'grey.300', borderRadius: '10px', px: 1.5, py: 1, mb: 1.2, textAlign: 'right' }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', minHeight: 18, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
          {state.op && state.acc !== null ? `${state.acc} ${OP_SIGN[state.op]}` : ' '}
        </Typography>
        <Typography
          role="status"
          aria-live="polite"
          aria-label={`Calculator shows ${state.display}`}
          sx={{
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontVariantNumeric: 'tabular-nums',
            fontWeight: 700,
            fontSize: state.display.length > 11 ? 18 : 24,
            lineHeight: 1.3,
            color: state.error ? 'error.main' : 'text.primary',
            overflowWrap: 'anywhere',
          }}
        >
          {state.display}
        </Typography>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0.8 }}>
        {PADS.map((pad) => (
          <ButtonBase
            key={pad.name}
            aria-label={pad.name}
            onClick={() => press(pad.key)}
            sx={{
              height: 44,
              borderRadius: '10px',
              fontSize: 17,
              fontWeight: 700,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              color: pad.tone === 'equals' ? 'white' : pad.tone === 'op' ? 'primary.dark' : 'text.primary',
              bgcolor: pad.tone === 'equals' ? 'primary.main' : pad.tone === 'op' ? '#dbeafe' : pad.tone === 'muted' ? '#e2e8f0' : '#f1f5f9',
              transition: 'background-color .12s ease',
              '&:hover': { bgcolor: pad.tone === 'equals' ? 'primary.dark' : '#cbd5e1' },
              '&.Mui-focusVisible': { outline: '3px solid #f59e0b', outlineOffset: 1 },
            }}
          >
            {pad.label}
          </ButtonBase>
        ))}
      </Box>
    </Paper>
  )
}
