import type { Metadata } from 'next'
import Breathing from '../../../views/Breathing'

export const metadata: Metadata = {
  title: 'Paced breathing',
  description: 'Breathe in for 4 and out for 6, for one to three minutes. Free, no sign-up, nothing saved.',
  alternates: { canonical: '/exercises/breathing' },
}

export default function Page() {
  return <Breathing />
}
