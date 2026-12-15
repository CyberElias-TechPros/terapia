import type { Metadata } from 'next'
import Offline from '../../views/Offline'

export const metadata: Metadata = { title: 'No connection', robots: { index: false, follow: false } }

export default function Page() {
  return <Offline />
}
