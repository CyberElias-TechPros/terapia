import type { Metadata } from 'next'
import ThoughtRecordFlow from '../../../../views/ThoughtRecordFlow'

export const metadata: Metadata = { title: 'Thought record' }

export default function Page() {
  return <ThoughtRecordFlow />
}
