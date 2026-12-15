import type { Metadata } from 'next'
import ThoughtRecords from '../../../views/ThoughtRecords'

export const metadata: Metadata = { title: 'Thought records' }

export default function Page() {
  return <ThoughtRecords />
}
