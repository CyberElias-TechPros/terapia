import type { Metadata } from 'next'
import { og } from '../../lib/site'
import Login from '../../views/Login'

export const metadata: Metadata = {
  title: 'Sign in',
  description:
    'Sign in to AceMinds to continue your CBT practice for JAMB, WAEC, NECO and Post-UTME.',
  alternates: { canonical: '/login' },
  openGraph: og({ title: 'Sign in | AceMinds', path: '/login' }),
}

export default function LoginPage() {
  return <Login />
}
