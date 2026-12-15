import type { Metadata } from 'next'
import Grounding from '../../../views/Grounding'

export const metadata: Metadata = {
  title: '5-4-3-2-1 grounding',
  description: 'A five-minute grounding exercise that brings your attention back to the present, one sense at a time. Free, no sign-up, nothing saved.',
  alternates: { canonical: '/exercises/grounding' },
}

export default function Page() {
  return <Grounding />
}
