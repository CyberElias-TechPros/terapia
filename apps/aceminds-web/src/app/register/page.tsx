import type { Metadata } from 'next'
import Register from '../../views/Register'

export const metadata: Metadata = {
  title: 'Create free account',
  description:
    'Create a free AceMinds account and start practising CBT questions for JAMB, WAEC, NECO and Post-UTME in minutes.',
  alternates: { canonical: '/register' },
}

export default function RegisterPage() {
  return <Register />
}
