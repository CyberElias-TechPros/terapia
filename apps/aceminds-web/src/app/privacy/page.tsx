import type { Metadata } from 'next'
import { og } from '../../lib/site'
import Legal from '../../views/Legal'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'How AceMinds collects, uses and protects your personal data, practice history and payment information.',
  alternates: { canonical: '/privacy' },
  openGraph: og({ title: 'Privacy Policy | AceMinds', path: '/privacy' }),
}

export default function PrivacyPage() {
  return <Legal which="privacy" />
}
