import type { Metadata } from 'next'
import Landing from '../views/Landing'
import { JsonLd } from '../components/JsonLd'
import { getPublicCatalog } from '../lib/publicCatalog'
import { HOME_FAQS, appJsonLd, bankFaq, faqJsonLd, og, roundedDown } from '../lib/site'

// The live question count is read again every six hours (CATALOG_MAX_AGE).
export const revalidate = 21600

const TITLE = 'AceMinds — CBT Exam Prep for JAMB, WAEC & NECO'
const DESCRIPTION =
  'Free online CBT practice for JAMB UTME, WAEC, NECO and Post-UTME. Past questions by subject and topic, instant marking, timed practice, full mock exams and progress tracking.'

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: og({ title: TITLE, description: DESCRIPTION, path: '/' }),
}

export default async function HomePage() {
  // Counts come from the database's own public count; when it cannot be read the page
  // simply says nothing about numbers.
  const { subjects, totals } = await getPublicCatalog()
  const counted = bankFaq(totals, subjects.length)
  // The questions shown on the page and the ones in the structured data are the same list.
  const faqs = counted ? [HOME_FAQS[0], counted, ...HOME_FAQS.slice(1)] : HOME_FAQS
  const bank = counted && totals ? { questions: roundedDown(totals.total), subjects: subjects.length } : undefined

  return (
    <>
      <JsonLd data={[appJsonLd(), faqJsonLd(faqs)]} />
      <Landing faqs={faqs} bank={bank} />
    </>
  )
}
