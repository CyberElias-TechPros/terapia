'use client'

import { Box, Container, Typography } from '@mui/material'
import { motion } from 'framer-motion'

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, ease: 'easeOut' as const },
}

interface Section {
  h: string
  p: string[]
}

const TERMS: Section[] = [
  {
    h: '1. What AceMinds is',
    p: [
      'AceMinds is an independent study tool for Nigerian CBT examinations (JAMB UTME, WAEC SSCE, NECO SSCE). We are not affiliated with, endorsed by, or acting on behalf of JAMB, WAEC or NECO.',
      'By creating an account you agree to these terms. If you do not agree, do not use the service.',
    ],
  },
  {
    h: '2. Accounts',
    p: [
      'You are responsible for keeping your login credentials secure. One person per account; do not share or resell access.',
      'You must provide accurate information and be at least the age of consent in Nigeria (13+) to use the service unattended.',
    ],
  },
  {
    h: '3. Free and paid plans',
    p: [
      'The Free plan has daily practice and mock allowances as published on the pricing page. Paid plans remove those allowances for their paid period.',
      'Payments are processed by Paystack. Plan fees are charged for the advertised period and, unless cancelled before renewal, renew for the same period at the then-current price. You can cancel anytime — access continues until the period ends.',
      'Refunds: where required by Nigerian consumer protection law, or where a payment is verified as erroneous, contact support within 7 days of payment.',
    ],
  },
  {
    h: '4. Acceptable use',
    p: [
      'Do not scrape, resell, republish or mass-download question banks from the service; do not attempt to bypass answer protection, rate limits or entitlements; do not use the service for any unlawful purpose.',
      'We may suspend accounts that abuse the platform or its content sources.',
    ],
  },
  {
    h: '5. Content and intellectual property',
    p: [
      'The AceMinds interface, branding and original explanations are owned by AceMinds. Past-question material is sourced from third-party providers and exam bodies for study use; see Attribution below. Question content remains the property of the respective examination bodies and rights holders.',
      'We run an editorial review pipeline: imported questions are held as drafts and only published after review. If you believe content infringes your rights, contact support@aceminds.name.ng and we will act promptly.',
    ],
  },
  {
    h: '6. Attribution',
    p: [
      'Past-question data sources include: ALOC Station (aloc.com.ng), SmarTest (smartest.ng), jambcbt-premium and okosodo-past-question (GitHub). Trademarks and exam names belong to their owners.',
    ],
  },
  {
    h: '7. Disclaimers and liability',
    p: [
      'The service is provided "as is". Study outcomes depend on your own effort; we do not guarantee any exam score. To the maximum extent permitted by law, AceMinds is not liable for indirect or consequential damages arising from use of the service.',
    ],
  },
  {
    h: '8. Changes and contact',
    p: [
      'We may update these terms; material changes will be announced in-app. Questions: support@aceminds.name.ng.',
      'Last updated: 12 December 2026.',
    ],
  },
]

const PRIVACY: Section[] = [
  {
    h: '1. What we collect',
    p: [
      'Account data: email address, name you provide, exam type, chosen subjects and target score.',
      'Study data: your practice answers, mock sessions, scores and progress metrics — used to power your analytics and recommendations.',
      'Payment data: Paystack handles card/bank details; we store only transaction references, amounts and plan status. We never see your full card number.',
    ],
  },
  {
    h: '2. How we use it',
    p: [
      'To run the service: authenticate you, score sessions, show your progress, enforce plan allowances and prevent abuse.',
      'To improve content: aggregated, de-identified accuracy patterns guide which topics need better explanations.',
      'We do not sell your personal data. We do not run third-party advertising trackers.',
    ],
  },
  {
    h: '3. Sharing',
    p: [
      'Infrastructure providers (Supabase for hosting/database/auth; Paystack for payments) process data on our behalf under their own safeguards.',
      'We disclose data only where required by law or to protect the rights and safety of users.',
    ],
  },
  {
    h: '4. Retention and security',
    p: [
      'Study history is retained while your account exists so your progress survives. Deleting your account removes personal identifiers; minimal financial records are kept as required by Nigerian tax and consumer law.',
      'Data is encrypted in transit, stored with row-level security, and access is restricted to the service itself.',
    ],
  },
  {
    h: '5. Your rights',
    p: [
      'You can view and edit your profile in Settings at any time. To request export or deletion of your data, email support@aceminds.name.ng.',
      'This service is not directed at children under 13 without a guardian.',
    ],
  },
  {
    h: '6. Contact',
    p: [
      'Data protection questions: support@aceminds.name.ng. Last updated: 12 December 2026.',
    ],
  },
]

export default function Legal({ which }: { which: 'terms' | 'privacy' }) {
  const sections = which === 'terms' ? TERMS : PRIVACY
  const title = which === 'terms' ? 'Terms of Service' : 'Privacy Policy'
  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
      <motion.div {...fadeUp}>
        <Typography variant="overline" color="text.secondary">Legal</Typography>
        <Typography variant="h3" className="font-display" fontWeight={700} mb={3}>{title}</Typography>
        <Box sx={{ display: 'grid', gap: 3 }}>
          {sections.map((s) => (
            <Box key={s.h}>
              <Typography variant="h6" className="font-display" fontWeight={700} mb={1}>{s.h}</Typography>
              {s.p.map((para, i) => (
                <Typography key={i} color="text.secondary" lineHeight={1.8} mb={1}>{para}</Typography>
              ))}
            </Box>
          ))}
        </Box>
      </motion.div>
    </Container>
  )
}
