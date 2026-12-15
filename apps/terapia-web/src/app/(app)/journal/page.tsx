import type { Metadata } from 'next'
import Journal from '../../../views/Journal'

export const metadata: Metadata = { title: 'Journal' }

export default function Page() {
  return <Journal />
}
