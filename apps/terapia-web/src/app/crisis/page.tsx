import type { Metadata } from 'next'
import Crisis from '../../views/Crisis'

export const metadata: Metadata = {
  title: 'Crisis support',
  description: 'Emergency and helpline contacts in Nigeria. Always free to open, with no sign-up. Terapia is not monitored in real time.',
  alternates: { canonical: '/crisis' },
}

export default function Page() {
  return <Crisis />
}
