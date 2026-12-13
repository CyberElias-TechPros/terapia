// Plans + Paystack checkout helpers (data comes from the `plans` table; RLS
// only exposes active plans to anon/authenticated readers).
import { supabase } from './supabase'

export interface Plan {
  id: string
  code: string
  name: string
  price_kobo: number
  currency: string
  duration_days: number
  entitlements: Record<string, unknown>
  sort: number
}

export function formatPrice(kobo: number): string {
  if (kobo <= 0) return '₦0'
  const naira = kobo / 100
  return `₦${naira.toLocaleString('en-NG')}`
}

export function planPeriod(plan: Plan): string {
  if (plan.price_kobo === 0) return 'forever'
  if (plan.duration_days >= 360) return '/year'
  if (plan.duration_days >= 28 && plan.duration_days <= 31) return '/month'
  return `/${plan.duration_days} days`
}

/** Entitlement lines shown on pricing cards, derived from stored entitlements. */
export function planPerks(plan: Plan): string[] {
  const e = plan.entitlements ?? {}
  const perks: string[] = []
  const practiceLimit = e['practice_daily_limit']
  perks.push(
    practiceLimit === null || practiceLimit === undefined
      ? 'Unlimited practice questions'
      : `${practiceLimit} practice questions / day`,
  )
  const mocks = e['mocks']
  perks.push(
    mocks === null || mocks === undefined ? 'Unlimited mock exams' : `${mocks} mock exam${Number(mocks) === 1 ? '' : 's'} / day`,
  )
  // Theory practice arrives with migration 0007; list it only once the plan carries it.
  if ('theory_daily_limit' in e) {
    const theory = e['theory_daily_limit']
    perks.push(theory === null || theory === undefined ? 'Unlimited theory questions' : `${theory} theory questions / day`)
  }
  if (e['analytics'] === 'advanced') perks.push('Advanced weak-topic analytics')
  // Only list what the product delivers today. (`offline` is a reserved entitlement for a
  // feature that has not shipped — never advertise it until it does.)
  if (plan.price_kobo > 0) perks.push('One-off payment — no automatic renewal')
  return perks
}

/** Shown in demo mode (no backend): the same shape as the live `plans` table, nothing is sold. */
export const DEMO_PLANS: Plan[] = [
  { id: 'demo-free', code: 'free', name: 'Free', price_kobo: 0, currency: 'NGN', duration_days: 3650, entitlements: { practice_daily_limit: 20, theory_daily_limit: 10, mocks: 1 }, sort: 0 },
  { id: 'demo-basic', code: 'basic', name: 'Basic', price_kobo: 150000, currency: 'NGN', duration_days: 30, entitlements: { practice_daily_limit: null, theory_daily_limit: null, mocks: 10 }, sort: 1 },
  { id: 'demo-premium', code: 'premium', name: 'Premium', price_kobo: 1000000, currency: 'NGN', duration_days: 365, entitlements: { practice_daily_limit: null, theory_daily_limit: null, mocks: null, analytics: 'advanced' }, sort: 2 },
]

export async function fetchPlans(): Promise<Plan[]> {
  if (!supabase) return DEMO_PLANS
  const { data, error } = await supabase
    .from('plans')
    .select('id, code, name, price_kobo, currency, duration_days, entitlements, sort')
    .eq('active', true)
    .order('sort', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as Plan[]
}
