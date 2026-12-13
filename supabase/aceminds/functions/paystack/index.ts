// ============================================================
// AceMinds — Paystack webhook receiver.
//
//   POST /functions/v1/paystack  (verify_jwt = false)
//   Headers: x-paystack-signature = HMAC_SHA512(rawBody, SECRET_KEY)
//
// Handles:
//   charge.success  → verify with Paystack API, mark transaction success,
//                     activate/extend the matching subscription
//   charge.failed   → mark transaction failed (no entitlement change)
//
// Idempotent: references already processed are no-ops.
// ============================================================
import { createClient } from 'npm:@supabase/supabase-js@2'

// Inlined from _shared/cors.ts: API-body deploys ship a single file, so
// relative imports fail to resolve at boot (BOOT_ERROR).
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function error(code: string, message: string, status = 400): Response {
  return json({ error: { code, message } }, status)
}

/**
 * The only Paystack fields we keep. The full payload carries card details (BIN, last 4,
 * a reusable authorization code) and customer data that we have no reason to store.
 */
function paymentSummary(payload: unknown): Record<string, unknown> {
  const p = (payload ?? {}) as Record<string, unknown>
  const keep = ['id', 'status', 'amount', 'currency', 'paid_at', 'channel', 'gateway_response', 'reference']
  return Object.fromEntries(keep.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]))
}

// NOTE: this helper is duplicated in functions/cbt/index.ts and functions/paystack/index.ts
// (single-file deploys cannot share imports). Keep both copies identical.
/**
 * Mark a Paystack-verified payment as successful exactly once and extend the buyer's plan.
 * The compare-and-set on `status` makes it safe against duplicate webhook deliveries and
 * against the webhook racing the buyer's return to the app. Returns false when another
 * request already activated this payment.
 */
async function activatePaidTransaction(
  // deno-lint-ignore no-explicit-any
  svc: any,
  txId: string,
  verified: unknown,
): Promise<boolean> {
  const { data: claimed, error: claimErr } = await svc
    .from('payment_transactions')
    .update({ status: 'success', verified_at: new Date().toISOString(), raw: paymentSummary(verified) })
    .eq('id', txId)
    .in('status', ['pending', 'failed'])
    .select('id, user_id, plan_id, plans(code, duration_days)')
  if (claimErr) throw new Error(claimErr.message)
  const tx = claimed?.[0] as
    | { id: string; user_id: string; plan_id: string | null; plans: { code: string; duration_days: number } | null }
    | undefined
  if (!tx) return false
  const plan = tx.plans
  if (!plan || !tx.plan_id) return true

  const now = Date.now()
  const { data: existing } = await svc
    .from('subscriptions')
    .select('id, current_period_end')
    .eq('user_id', tx.user_id)
    .eq('plan_id', tx.plan_id)
    .in('status', ['active', 'trialing'])
    .order('current_period_end', { ascending: false })
    .limit(1)
    .maybeSingle()

  // Paying again while a period is running adds time on top; it never shortens it.
  const base =
    existing && new Date(existing.current_period_end).getTime() > now
      ? new Date(existing.current_period_end).getTime()
      : now
  const periodEnd = new Date(base + plan.duration_days * 86_400_000).toISOString()

  const { error: subErr } = existing
    ? await svc.from('subscriptions').update({ status: 'active', current_period_end: periodEnd }).eq('id', existing.id)
    : await svc.from('subscriptions').insert({
        user_id: tx.user_id,
        plan_id: tx.plan_id,
        status: 'active',
        started_at: new Date().toISOString(),
        current_period_end: periodEnd,
      })
  if (subErr) {
    // Release the claim so a retry (Paystack re-delivers on non-2xx) can finish the job.
    await svc.from('payment_transactions').update({ status: 'pending', verified_at: null }).eq('id', tx.id)
    throw new Error(subErr.message)
  }
  return true
}


async function verifySignature(rawBody: string, signature: string | null): Promise<boolean> {
  const secret = Deno.env.get('PAYSTACK_SECRET_KEY')
  if (!secret || !signature) return false
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['sign'],
  )
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(rawBody))
  const expected = [...new Uint8Array(mac)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  // constant-time-ish compare
  if (expected.length !== signature.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i)
  }
  return diff === 0
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return error('method_not_allowed', 'POST only', 405)

  try {
    const rawBody = await req.text()
    const signature = req.headers.get('x-paystack-signature')
    if (!(await verifySignature(rawBody, signature))) {
      return error('invalid_signature', 'Invalid webhook signature', 401)
    }

    const event = JSON.parse(rawBody) as {
      event?: string
      data?: {
        reference?: string
        amount?: number
        currency?: string
        status?: string
        metadata?: { user_id?: string; plan?: string }
      }
    }
    const data = event.data ?? {}
    const reference = data.reference
    if (!reference) return json({ received: true })

    const url = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const svc = createClient(url, serviceKey, { auth: { persistSession: false } })

    const { data: tx } = await svc
      .from('payment_transactions')
      .select('id, user_id, status, amount_kobo, currency, plan_id, plans(code, duration_days)')
      .eq('reference', reference)
      .maybeSingle()

    if (!tx) {
      // Unknown reference — acknowledge so Paystack stops retrying.
      console.warn('paystack webhook: unknown reference', reference)
      return json({ received: true, ignored: true })
    }
    if (tx.status === 'success') return json({ received: true, idempotent: true })

    if (event.event === 'charge.failed') {
      await svc.from('payment_transactions').update({ status: 'failed', raw: paymentSummary(data) }).eq('id', tx.id)
      return json({ received: true })
    }

    if (event.event !== 'charge.success') {
      return json({ received: true, ignored: true })
    }

    // Server-side verification — never trust the webhook payload alone.
    const secret = Deno.env.get('PAYSTACK_SECRET_KEY')!
    const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` },
    })
    const verifyJson = (await verifyRes.json().catch(() => ({}))) as {
      status?: boolean
      data?: { status?: string; amount?: number; currency?: string; paid_at?: string }
    }
    const v = verifyJson.data
    if (verifyRes.status >= 500 || verifyRes.status === 429) {
      // Paystack could not answer just now. Say so (non-2xx) and it will send the event
      // again; marking the payment failed here would strand someone who has paid.
      console.error('paystack webhook: verify unavailable', reference, verifyRes.status)
      return error('verify_unavailable', 'Could not verify the payment yet', 503)
    }
    if (!verifyJson.status || !v || v.status !== 'success') {
      await svc.from('payment_transactions').update({ status: 'failed', raw: paymentSummary(v) }).eq('id', tx.id)
      return json({ received: true, verified: false })
    }
    const currencyOk = !v.currency || v.currency === tx.currency
    if (v.amount !== tx.amount_kobo || !currencyOk) {
      // Paid the wrong amount/currency for this plan: never grant access. Acknowledge with
      // 200 so Paystack stops retrying; the mismatch is logged for manual review/refund.
      console.error('paystack webhook: amount/currency mismatch', reference, v.amount, v.currency, tx.amount_kobo, tx.currency)
      await svc.from('payment_transactions').update({ status: 'failed', raw: paymentSummary(v) }).eq('id', tx.id)
      return json({ received: true, verified: false, reason: 'amount_mismatch' })
    }

    const activated = await activatePaidTransaction(svc, tx.id, v)
    return json({ received: true, activated, ...(activated ? {} : { idempotent: true }) })
  } catch (e) {
    console.error('paystack webhook error', e)
    return error('internal', 'Internal error', 500)
  }
})
