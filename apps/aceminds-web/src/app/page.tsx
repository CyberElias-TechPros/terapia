import type { Metadata } from 'next'
import Landing from '../views/Landing'
import { Footer } from '../components/Shell'

export const metadata: Metadata = {
  title: {
    absolute: 'AceMinds — CBT Exam Prep for JAMB, WAEC & NECO',
  },
  description:
    'Prepare for JAMB, WAEC, NECO and Post-UTME with real CBT past questions. Timed practices, full mock exams, instant scoring and progress tracking.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'AceMinds — CBT Exam Prep for JAMB, WAEC & NECO',
    description:
      'Real CBT past questions, timed mock exams and progress tracking for JAMB, WAEC, NECO and Post-UTME.',
    url: '/',
    images: [{ url: 'https://aceminds.name.ng/images/og-cover.jpg' }],
  },
}

export default function HomePage() {
  return (
    <>
      <Landing />
      <Footer />
    </>
  )
}
