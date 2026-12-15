import type { Metadata } from 'next'
import Landing from '../views/Landing'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default function Page() {
  return <Landing />
}
