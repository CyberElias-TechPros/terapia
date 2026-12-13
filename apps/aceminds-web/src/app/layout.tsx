import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import Providers from './Providers'
import { Shell } from '../components/Shell'
import { JsonLd } from '../components/JsonLd'

// Self-hosted variable fonts (via @fontsource-variable) — no build-time
// Google Fonts fetch, no external render-blocking request for users.
const dmSans = localFont({
  src: [
    {
      path: '../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',
      weight: '100 1000',
      style: 'normal',
    },
    {
      path: '../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-italic.woff2',
      weight: '100 1000',
      style: 'italic',
    },
  ],
  display: 'swap',
  variable: '--font-dm-sans',
  fallback: ['system-ui', 'sans-serif'],
})

const fraunces = localFont({
  src: [
    {
      path: '../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2',
      weight: '100 900',
      style: 'normal',
    },
    {
      path: '../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-italic.woff2',
      weight: '100 900',
      style: 'italic',
    },
  ],
  display: 'swap',
  variable: '--font-fraunces',
  fallback: ['Georgia', 'serif'],
})

const SITE_URL = 'https://aceminds.name.ng'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'AceMinds — CBT Exam Prep for JAMB, WAEC & NECO',
    template: '%s | AceMinds',
  },
  description:
    'Ace real CBT exams with a bank of past questions for JAMB, WAEC, NECO, Post-UTME and university courses. Take timed practices, full mock exams and track your progress.',
  keywords: [
    'JAMB CBT practice',
    'WAEC past questions',
    'NECO CBT',
    'Post-UTME practice',
    'CBT exam preparation Nigeria',
    'online CBT practice',
  ],
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: 'AceMinds',
    title: 'AceMinds — CBT Exam Prep for JAMB, WAEC & NECO',
    description:
      'Practice real CBT questions, take timed mock exams and track your progress for JAMB, WAEC, NECO, Post-UTME and university courses.',
    locale: 'en_NG',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AceMinds — CBT Exam Prep for JAMB, WAEC & NECO',
    description:
      'Practice real CBT questions, take timed mock exams and track your progress for JAMB, WAEC, NECO, Post-UTME and university courses.',
  },
  icons: {
    icon: [
      {
        url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%2322356f'/%3E%3Cstop offset='1' stop-color='%232357d3'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='128' height='128' rx='30' fill='url(%23g)'/%3E%3Ctext x='64' y='88' font-size='72' font-weight='700' text-anchor='middle' fill='white' font-family='Arial, sans-serif'%3EA%3C/text%3E%3C/svg%3E",
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" className={`${dmSans.variable} ${fraunces.variable}`}>
      <body>
        <JsonLd
          data={[
            {
              '@context': 'https://schema.org',
              '@type': 'Organization',
              '@id': `${SITE_URL}/#organization`,
              name: 'AceMinds',
              url: SITE_URL,
              logo: `${SITE_URL}/images/og-cover.jpg`,
              email: 'support@aceminds.name.ng',
              areaServed: 'NG',
            },
            {
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              '@id': `${SITE_URL}/#website`,
              name: 'AceMinds',
              url: SITE_URL,
              inLanguage: 'en-NG',
              publisher: { '@id': `${SITE_URL}/#organization` },
            },
          ]}
        />
        <Providers>
          <Shell>{children}</Shell>
        </Providers>
      </body>
    </html>
  )
}
