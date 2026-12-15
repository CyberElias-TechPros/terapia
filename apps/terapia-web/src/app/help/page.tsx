import type { Metadata } from 'next'
import Help from '../../views/Help'

export const metadata: Metadata = {
  title: 'Help',
  description: 'How to use Terapia: where your notes are kept, using it offline, the passcode lock, and moving to another phone.',
  alternates: { canonical: '/help' },
}

export default function Page() {
  return <Help />
}
