// A four-function calculator with square root, like the one on the exam-hall screen.
// Pure state machine: the component only draws it.

export type CalcOp = '+' | '-' | '*' | '/'

export interface CalcState {
  /** What the screen shows. */
  display: string
  /** The number waiting on the left of the pending operation. */
  acc: number | null
  op: CalcOp | null
  /** True when the next digit starts a new number instead of extending the one shown. */
  fresh: boolean
  error: boolean
}

export type CalcKey =
  | { type: 'digit'; digit: string }
  | { type: 'dot' }
  | { type: 'op'; op: CalcOp }
  | { type: 'equals' }
  | { type: 'sqrt' }
  | { type: 'negate' }
  | { type: 'back' }
  | { type: 'clear' }

export const CALC_START: CalcState = { display: '0', acc: null, op: null, fresh: true, error: false }

const MAX_DIGITS = 12

/** A result as the screen shows it: no floating-point dust (0.1 + 0.2 reads 0.3). */
export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return 'Error'
  const rounded = Number(n.toPrecision(MAX_DIGITS))
  if (rounded === 0) return '0'
  const size = Math.abs(rounded)
  const plain = String(rounded)
  if (size < 1e12 && size >= 1e-9 && !plain.includes('e')) return plain
  return rounded.toExponential(6).replace(/\.?0+e/, 'e').replace('e+', 'e')
}

function apply(a: number, b: number, op: CalcOp): number {
  if (op === '+') return a + b
  if (op === '-') return a - b
  if (op === '*') return a * b
  return b === 0 ? Number.NaN : a / b
}

function show(n: number, rest: Pick<CalcState, 'acc' | 'op'>): CalcState {
  const display = formatNumber(n)
  if (display === 'Error') return { ...CALC_START, display, error: true }
  return { display, ...rest, fresh: true, error: false }
}

export function calcReduce(state: CalcState, key: CalcKey): CalcState {
  if (key.type === 'clear') return CALC_START
  // After an error only a new number (or Clear) makes sense.
  const s = state.error ? CALC_START : state
  const current = Number(s.display)

  switch (key.type) {
    case 'digit': {
      if (s.fresh) return { ...s, display: key.digit, fresh: false }
      if (s.display === '0') return { ...s, display: key.digit }
      if (s.display === '-0') return { ...s, display: `-${key.digit}` }
      if (s.display.replace(/[-.]/g, '').length >= MAX_DIGITS) return s
      return { ...s, display: s.display + key.digit }
    }
    case 'dot': {
      if (s.fresh) return { ...s, display: '0.', fresh: false }
      return s.display.includes('.') ? s : { ...s, display: `${s.display}.` }
    }
    case 'op': {
      // "6 × −" changes the operation; "6 × 7 +" works out 42 first.
      if (s.op && s.acc !== null && !s.fresh) return show(apply(s.acc, current, s.op), { acc: apply(s.acc, current, s.op), op: key.op })
      return { ...s, acc: s.op && s.acc !== null ? s.acc : current, op: key.op, fresh: true }
    }
    case 'equals': {
      if (!s.op || s.acc === null) return { ...s, fresh: true }
      return show(apply(s.acc, current, s.op), { acc: null, op: null })
    }
    case 'sqrt':
      return show(current < 0 ? Number.NaN : Math.sqrt(current), { acc: s.acc, op: s.op })
    case 'negate': {
      if (s.display === '0' || s.display === '0.') return s
      return { ...s, display: s.display.startsWith('-') ? s.display.slice(1) : `-${s.display}`, fresh: false }
    }
    case 'back': {
      if (s.fresh) return s
      const cut = s.display.slice(0, -1)
      return { ...s, display: cut === '' || cut === '-' ? '0' : cut }
    }
  }
}

/** Which calculator key a keyboard key stands for (letters are left alone: A–E answer the question). */
export function calcKeyFor(key: string): CalcKey | null {
  if (/^[0-9]$/.test(key)) return { type: 'digit', digit: key }
  if (key === '.' || key === ',') return { type: 'dot' }
  if (key === '+' || key === '-' || key === '*' || key === '/') return { type: 'op', op: key }
  if (key === '=') return { type: 'equals' }
  if (key === 'Backspace') return { type: 'back' }
  return null
}
