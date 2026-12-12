import type { Metadata } from 'next'
import Reset from '../../views/Reset'

export const metadata: Metadata = {
  title: 'Reset password',
  description: 'Reset your AceMinds account password via email.',
  alternates: { canonical: '/reset' },
}

export default function ResetPage() {
  return <Reset />
}
