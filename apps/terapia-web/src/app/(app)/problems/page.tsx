import type { Metadata } from 'next'
import Problems from '../../../views/Problems'

export const metadata: Metadata = { title: 'Problem solving' }

export default function Page() {
  return <Problems />
}
