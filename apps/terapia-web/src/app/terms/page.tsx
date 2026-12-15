import type { Metadata } from 'next'
import Terms from '../../views/Terms'

export const metadata: Metadata = {
  title: 'Terms of use',
  description: 'The terms for using Terapia, in plain words. Terapia is educational self-help, not therapy and not an emergency service.',
  alternates: { canonical: '/terms' },
}

export default function Page() {
  return <Terms />
}
