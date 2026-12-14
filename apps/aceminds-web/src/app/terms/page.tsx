import type { Metadata } from 'next'
import { og } from '../../lib/site'
import Legal from '../../views/Legal'

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'AceMinds terms of service: account rules, subscriptions, acceptable use and disclaimers for the CBT practice platform.',
  alternates: { canonical: '/terms' },
  openGraph: og({ title: 'Terms of Service | AceMinds', path: '/terms' }),
}

export default function TermsPage() {
  return <Legal which="terms" />
}
