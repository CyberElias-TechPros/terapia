'use client'

import { useEffect, useState } from 'react'
import {
  Alert, Box, Button, Card, CardContent, Chip, Container, Typography,
} from '@mui/material'
import CheckCircle from '@mui/icons-material/CheckCircle'
import RocketLaunch from '@mui/icons-material/RocketLaunch'
import { motion } from 'framer-motion'
import { Link } from '../lib/router'
import { useSearchParams } from 'next/navigation'
import { getMe, startCheckout, verifyCheckout, CbtError, type MePayload } from '../lib/cbt'
import { fetchPlans, formatPrice, planPeriod, planPerks, type Plan } from '../lib/billing'
import { remote } from '../lib/cbt'
import { track } from '../lib/analytics'

const fadeUp = {
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: 'easeOut' as const },
}

export default function Upgrade() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [me, setMe] = useState<MePayload | null>(null)
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null)
  const params = useSearchParams()

  useEffect(() => {
    fetchPlans().then(setPlans).catch(() => undefined)
    if (remote) getMe().then(setMe).catch(() => undefined)
    track('upgrade_view')
  }, [])

  // Returned from Paystack — poll entitlements briefly so the card flips to active.
  useEffect(() => {
    const ref = params?.get('ref')
    if (!ref || !remote) return
    // `?ref=` only proves the browser came back from checkout — not that money moved.
    // The plan flips when the verified Paystack webhook lands, so say "checking" until it does.
    setMessage({ kind: 'info', text: 'Checking your payment with Paystack…' })
    let tries = 0
    let stopped = false
    const timer = setInterval(async () => {
      if (stopped) return
      tries += 1
      try {
        // Ask the server to confirm with Paystack directly; the webhook is the backup path.
        const status = await verifyCheckout(ref)
        if (stopped) return
        if (status === 'failed') {
          stopped = true
          clearInterval(timer)
          setMessage({
            kind: 'error',
            text: 'Paystack reports that this payment did not go through, so your plan has not changed. You have not been upgraded — please try again.',
          })
          return
        }
        const m = await getMe()
        setMe(m)
        if (m.plan.code !== 'free') {
          setMessage({ kind: 'success', text: `You're on ${m.plan.code === 'premium' ? 'Premium' : 'Basic'} — enjoy!` })
          track('pay_success', { plan: m.plan.code })
          clearInterval(timer)
        } else if (tries >= 10) {
          setMessage({
            kind: 'info',
            text: "We haven't received confirmation from Paystack yet. If you completed payment, your plan activates automatically within a few minutes — refresh this page. Charged but still on Free after 30 minutes? Email support@aceminds.name.ng with your payment reference.",
          })
          clearInterval(timer)
        }
      } catch {
        if (tries >= 10) clearInterval(timer)
      }
    }, 3000)
    return () => {
      stopped = true
      clearInterval(timer)
    }
  }, [params])

  async function buy(plan: Plan) {
    if (!remote) {
      setMessage({ kind: 'error', text: 'Checkout needs the live app (demo mode).' })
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
        kind: 'error',
        text: err.code === 'payments_not_configured'
          ? 'Online payment is being activated shortly — check back soon.'
          : err.message,
      })
      setBusy('')
    }
  }

  const currentPlan = me?.plan.code ?? 'free'

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <motion.div {...fadeUp}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Chip icon={<RocketLaunch />} label="Early pricing — not locked in" color="secondary" variant="outlined" />
          <Typography variant="h3" className="font-display" fontWeight={700} mt={2}>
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
        <Alert severity={message.kind} sx={{ mb: 3, maxWidth: 700, mx: 'auto' }}>
          {message.text}
        </Alert>
      )}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
        {plans.map((p, i) => {
          const isCurrent = p.code === currentPlan
          const highlighted = p.code === 'basic' || (p.code === 'premium' && currentPlan === 'free')
          return (
            <motion.div key={p.id} {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 * i }}>
              <Card sx={{
                height: '100%', position: 'relative',
                border: highlighted ? '2px solid' : '1px solid rgba(0,0,0,.08)',
                borderColor: highlighted ? 'primary.main' : 'rgba(0,0,0,.08)',
                boxShadow: highlighted ? '0 24px 60px -30px rgba(37,99,235,.45)' : undefined,
              }}>
                {p.code === 'premium' && (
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
                  <Box sx={{ display: 'grid', gap: 1.2, mt: 2.5, mb: 3, minHeight: 150 }}>
                    {planPerks(p).map((perk) => (
                      <Box key={perk} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                        <CheckCircle sx={{ fontSize: 18, color: 'success.main', mt: 0.2 }} />
                        <Typography fontSize={14} lineHeight={1.5}>{perk}</Typography>
                      </Box>
                    ))}
                  </Box>
                  <Button
                    fullWidth variant={highlighted ? 'contained' : 'outlined'} size="large"
                    disabled={isCurrent || busy !== ''}
                    onClick={() => buy(p)}
                    sx={{ fontWeight: 700, py: 1.2 }}
                  >
                    {isCurrent ? 'Your current plan' : p.price_kobo === 0 ? 'Start free' : busy === p.code ? 'Opening…' : `Upgrade to ${p.name}`}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )
        })}
      </Box>

      <Box sx={{ textAlign: 'center', mt: 5 }}>
        <Typography variant="body2" color="text.secondary">
          Questions? <Link to="/terms">Terms</Link> · <Link to="/privacy">Privacy</Link> ·{' '}
          Payments secured by Paystack. Need help? Email support@aceminds.name.ng
        </Typography>
        {me?.subscription && (
          <Typography variant="caption" color="text.secondary" display="block" mt={1}>
            Current plan: {currentPlan} · active until {new Date(me.subscription.currentPeriodEnd).toLocaleDateString()} (no automatic renewal)
          </Typography>
        )}
      </Box>
    </Container>
  )
}
