import type { Metadata } from 'next'
import Welcome from '../../views/Welcome'

export const metadata: Metadata = {
  title: 'Before you begin',
  description: 'What Terapia can and cannot do, where your notes are kept, and your agreement.',
  alternates: { canonical: '/welcome' },
}

export default function Page() {
  return <Welcome />
}
