import type { Metadata } from 'next'
import Mood from '../../../views/Mood'

export const metadata: Metadata = { title: 'Mood check-in' }

export default function Page() {
  return <Mood />
}
