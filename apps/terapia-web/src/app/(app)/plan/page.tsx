import type { Metadata } from 'next'
import Plan from '../../../views/Plan'

export const metadata: Metadata = { title: 'My plan for harder days' }

export default function Page() {
  return <Plan />
}
