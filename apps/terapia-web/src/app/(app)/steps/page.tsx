import type { Metadata } from 'next'
import Steps from '../../../views/Steps'

export const metadata: Metadata = { title: 'Small steps' }

export default function Page() {
  return <Steps />
}
