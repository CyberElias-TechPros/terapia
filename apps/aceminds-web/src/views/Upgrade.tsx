'use client'

import { useEffect, useState } from 'react'
import {
  Alert, Box, Button, Card, CardContent, Chip, Container, Typography,
} from '@mui/material'
import CheckCircle from '@mui/icons-material/CheckCircle'
import RocketLaunch from '@mui/icons-material/RocketLaunch'
import { motion } from 'framer-motion'
import { Link } from '../lib/router'
import { queryParam } from '../lib/nav'
import { getMe, startCheckout, verifyCheckout, CbtError, type MePayload } from '../lib/cbt'
import { DEMO_PLANS, fetchPlans, formatPrice, planPeriod, planPerks, type Plan } from '../lib/billing'
import { remote } from '../lib/cbt'
import { track } from '../lib/analytics'

const fadeUp = {
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: 'easeOut' as const },
}

const SUPPORT_EMAIL = 'support@aceminds.name.ng'

type Message = { kind: 'success' | 'error' | 'info' | 'warning'; text: string }

export default function Upgrade() {
  const [plans, setPlans] = useState<Plan[] | null>(null)
  const [plansFailed, setPlansFailed] = useState(false)
  const [me, setMe] = useState<MePayload | null>(null)
  const [meFailed, setMeFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState<Message | null>(null)
  const [checking, setChecking] = useState(false)
  // The payment reference is read once, then removed from the address bar so a refresh
  // or a shared link does not re-run the check.
  const [ref, setRef] = useState<string | null>(null)

  useEffect(() => {
    const found = queryParam('ref') ?? queryParam('reference') ?? queryParam('trxref')
    if (found) {
      setRef(found)
      window.history.replaceState(null, '', window.location.pathname)
    }
    track('upgrade_view')
  }, [])

  useEffect(() => {
    let alive = true
    setPlansFailed(false)
    setMeFailed(false)
    if (remote) {
      fetchPlans()
        .then((p) => alive && setPlans(p))
        .catch(() => alive && setPlansFailed(true))
      getMe()
        .then((m) => alive && setMe(m))
        .catch(() => alive && setMeFailed(true))
    } else {
      setPlans(DEMO_PLANS)
    }
    return () => {
      alive = false
    }
  }, [attempt])

  const planName = (code: string) =>
    plans?.find((p) => p.code === code)?.name ?? code.charAt(0).toUpperCase() + code.slice(1)

  // Returned from Paystack. `?ref=` only proves the browser came back from checkout — not
  // that money moved — so the server confirms with Paystack before anything is promised.
  useEffect(() => {
    if (!ref || !remote) return
    let stopped = false
    let tries = 0
    let failures = 0
    const before = me?.subscription?.currentPeriodEnd ?? null
    setChecking(true)
    setMessage({ kind: 'info', text: 'Checking your payment with Paystack…' })

    const finish = (m: Message) => {
      stopped = true
      setChecking(false)
      setMessage(m)
    }

    async function poll() {
      if (stopped) return
      tries += 1
      const status = await verifyCheckout(ref as string)
      if (stopped) return
      if (status === null) failures += 1

      if (status === 'failed') {
        return finish({
          kind: 'error',
          text: 'Paystack reports that this payment did not go through, so your plan has not changed and you have not been charged for a plan. You can try again below.',
        })
      }
      if (status === 'not_found') {
        return finish({
          kind: 'warning',
          text: `We couldn't match this payment to your account. If you were charged, email ${SUPPORT_EMAIL} with the reference ${ref} and we will sort it out.`,
        })
      }
      if (status === 'not_configured') {
        return finish({ kind: 'info', text: 'Online payment is not switched on yet. You have not been charged.' })
      }
      if (status === 'success') {
        try {
          const m = await getMe()
          if (stopped) return
          setMe(m)
          const after = m.subscription?.currentPeriodEnd ?? null
          if (m.plan.code !== 'free' && after) {
            track('pay_success', { plan: m.plan.code })
            const until = new Date(after).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })
            return finish({
              kind: 'success',
              text: `Payment confirmed — you're on ${planName(m.plan.code)} until ${until}.${before && after !== before ? ' Your extra time has been added.' : ''}`,
            })
          }
        } catch {
          failures += 1
        }
      }
      if (tries >= 12) {
        return finish({
          kind: failures >= tries ? 'warning' : 'info',
          text:
            failures >= tries
              ? `We couldn't reach the server to confirm your payment. If you paid, your plan activates on its own — reload this page in a few minutes. Reference: ${ref}.`
              : `Paystack hasn't confirmed this payment yet. If you completed it, your plan activates on its own within a few minutes — reload this page. Charged but still on Free after 10 minutes? Email ${SUPPORT_EMAIL} with the reference ${ref}.`,
        })
      }
      setTimeout(() => void poll(), 3000)
    }
    void poll()
    return () => {
      stopped = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref])

  async function buy(plan: Plan) {
    if (!remote) {
      setMessage({ kind: 'info', text: 'This is the demo — nothing is charged here and every feature is already open.' })
      return
    }
    setBusy(plan.code)
    setMessage(null)
    track('checkout_start', { plan: plan.code })
    try {
      const { authorizationUrl } = await startCheckout(plan.code)
      window.location.href = authorizationUrl
    } catch (e) {
      const err = e as CbtError
      setMessage({
        kind: err.code === 'payments_not_configured' ? 'info' : 'error',
        text: err.code === 'payments_not_configured'
          ? 'Online payment is not switched on yet — check back soon. You have not been charged.'
          : `${err.message || "We couldn't open the payment page."} You have not been charged.`,
      })
      setBusy('')
    }
  }

  const currentPlan = me?.plan.code ?? 'free'
  const currentPrice = plans?.find((p) => p.code === currentPlan)?.price_kobo ?? 0
  // Until we know the learner's plan, a paid button could sell them something they already have.
  const planKnown = !remote || Boolean(me)

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <motion.div {...fadeUp}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Chip icon={<RocketLaunch />} label="Pay once — nothing renews by itself" color="secondary" variant="outlined" />
          <Typography variant="h3" component="h1" className="font-display" fontWeight={700} mt={2}>
            Unlock your full score
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 560, mx: 'auto' }}>
            Free gets you practising today. Paid plans raise the daily limits and show you
            exactly which topics to fix next. One-off payments through Paystack — nothing renews
            automatically.
          </Typography>
        </Box>
      </motion.div>

      {message && (
        <Alert severity={message.kind} role={message.kind === 'error' ? 'alert' : 'status'} sx={{ mb: 3, maxWidth: 700, mx: 'auto' }}>
          {message.text}
        </Alert>
      )}
      {(plansFailed || meFailed) && (
        <Alert
          severity="warning"
          role="alert"
          sx={{ mb: 3, maxWidth: 700, mx: 'auto' }}
          action={
            <Button color="inherit" size="small" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </Button>
          }
        >
          {plansFailed
            ? "We couldn't load the plans. Check your connection and try again."
            : "We couldn't check which plan you are on, so buying is paused to stop you paying twice."}
        </Alert>
      )}
      {!plans && !plansFailed && (
        <Typography color="text.secondary" role="status" sx={{ textAlign: 'center', py: 6 }}>
          Loading plans…
        </Typography>
      )}
      {plans && plans.length === 0 && (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
          Paid plans are not on sale yet. Everything on the Free plan is open to you.
        </Typography>
      )}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: `repeat(${Math.min(3, Math.max(1, plans?.length ?? 1))}, 1fr)` }, gap: 3 }}>
        {(plans ?? []).map((p, i) => {
          const isCurrent = p.code === currentPlan
          const isFree = p.price_kobo === 0
          // A cheaper plan would run alongside the better one and add nothing.
          const included = !isCurrent && p.price_kobo < currentPrice
          const highlighted = !included && !isFree && (currentPlan === 'free' ? p.code === 'basic' : isCurrent || p.price_kobo > currentPrice)
          const label = isFree
            ? isCurrent ? 'Your current plan' : 'Included in your plan'
            : included
              ? 'Included in your plan'
              : busy === p.code
                ? 'Opening Paystack…'
                : isCurrent
                  ? `Add ${p.duration_days} more days`
                  : `Upgrade to ${p.name}`
          return (
            <motion.div key={p.id} {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 * i }}>
              <Card sx={{
                height: '100%', position: 'relative', overflow: 'visible',
                border: highlighted ? '2px solid' : '1px solid rgba(0,0,0,.08)',
                borderColor: highlighted ? 'primary.main' : 'rgba(0,0,0,.08)',
                boxShadow: highlighted ? '0 24px 60px -30px rgba(37,99,235,.45)' : undefined,
              }}>
                {isCurrent && planKnown ? (
                  <Chip label="Your plan" color="success" size="small"
                    sx={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)' }} />
                ) : p.code === 'premium' && (
                  <Chip label="Best value" color="secondary" size="small"
                    sx={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)' }} />
                )}
                <CardContent sx={{ p: 3.5 }}>
                  <Typography variant="overline" color="text.secondary">{p.name}</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, mt: 0.5 }}>
                    <Typography className="font-display" fontSize={44} fontWeight={800}>
                      {formatPrice(p.price_kobo)}
                    </Typography>
                    <Typography color="text.secondary">{planPeriod(p)}</Typography>
                  </Box>
                  <Box sx={{ display: 'grid', gap: 1.2, mt: 2.5, mb: 3, minHeight: { md: 150 }, alignContent: 'start' }}>
                    {planPerks(p).map((perk) => (
                      <Box key={perk} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                        <CheckCircle sx={{ fontSize: 18, color: 'success.main', mt: 0.2 }} />
                        <Typography fontSize={14} lineHeight={1.5}>{perk}</Typography>
                      </Box>
                    ))}
                  </Box>
                  <Button
                    fullWidth variant={highlighted ? 'contained' : 'outlined'} size="large"
                    disabled={isFree || included || busy !== '' || checking || !planKnown}
                    onClick={() => void buy(p)}
                    sx={{ fontWeight: 700, py: 1.2 }}
                  >
                    {label}
                  </Button>
                  {isCurrent && !isFree && me?.subscription && (
                    <Typography variant="caption" color="text.secondary" display="block" textAlign="center" mt={1}>
                      Active until {new Date(me.subscription.currentPeriodEnd).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}. Paying again adds time on top.
                    </Typography>
                  )}
                  {!isCurrent && !isFree && !included && currentPrice > 0 && (
                    <Typography variant="caption" color="text.secondary" display="block" textAlign="center" mt={1}>
                      Starts today. Time left on {planName(currentPlan)} keeps running alongside — it is not paused or refunded.
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )
        })}
      </Box>

      <Box sx={{ textAlign: 'center', mt: 5 }}>
        <Typography variant="body2" color="text.secondary">
          <Link to="/terms">Terms</Link> · <Link to="/privacy">Privacy</Link> · Payments are handled by Paystack; we never
          see your card. Need help? Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </Typography>
        {me?.subscription && (
          <Typography variant="caption" color="text.secondary" display="block" mt={1}>
            Current plan: {planName(currentPlan)} · active until{' '}
            {new Date(me.subscription.currentPeriodEnd).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })} · nothing renews automatically
          </Typography>
        )}
      </Box>
    </Container>
  )
}
