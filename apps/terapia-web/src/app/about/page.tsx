import type { Metadata } from 'next'
import About from '../../views/About'

export const metadata: Metadata = {
  title: 'What Terapia is, and what it is not',
  description: 'Terapia is self-paced CBT self-help for adults. It is not therapy, not a diagnosis and not an emergency service.',
  alternates: { canonical: '/about' },
}

export default function Page() {
  return <About />
}
