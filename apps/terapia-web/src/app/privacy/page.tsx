import type { Metadata } from 'next'
import Privacy from '../../views/Privacy'

export const metadata: Metadata = {
  title: 'Privacy: your notes stay with you',
  description: 'What you write in Terapia is kept only in your browser on your own device. No account, no analytics, no adverts.',
  alternates: { canonical: '/privacy' },
}

export default function Page() {
  return <Privacy />
}
