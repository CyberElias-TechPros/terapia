import type { Metadata } from 'next'
import Legal from '../../views/Legal'

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'AceMinds terms of service: account rules, subscriptions, acceptable use and disclaimers for the CBT practice platform.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return <Legal which="terms" />
}
