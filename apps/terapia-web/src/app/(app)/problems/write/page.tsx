import type { Metadata } from 'next'
import ProblemFlow from '../../../../views/ProblemFlow'

export const metadata: Metadata = { title: 'Problem solving' }

export default function Page() {
  return <ProblemFlow />
}
