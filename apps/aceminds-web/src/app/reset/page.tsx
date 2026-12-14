import type { Metadata } from 'next'
import { og } from '../../lib/site'
import Reset from '../../views/Reset'

export const metadata: Metadata = {
  title: 'Reset password',
  description: 'Reset your AceMinds account password via email.',
  alternates: { canonical: '/reset' },
  openGraph: og({ title: 'Reset password | AceMinds', path: '/reset' }),
}

export default function ResetPage() {
  return <Reset />
}
