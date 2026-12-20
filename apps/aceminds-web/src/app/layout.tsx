import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import Script from 'next/script'
import './globals.css'
import Providers from './Providers'
import { Shell } from '../components/Shell'
import { JsonLd } from '../components/JsonLd'
import { LOGO_URL, OG_IMAGE, SITE_NAME, SITE_URL, SUMMARY, SUPPORT_EMAIL, TAGLINE, og } from '../lib/site'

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

const TITLE = 'AceMinds — CBT Exam Prep for JAMB, WAEC & NECO'
const DESCRIPTION =
  'Free online CBT practice for JAMB UTME, WAEC, NECO, Post-UTME and university courses: past questions by subject and topic, timed practice, full mock exams and progress tracking.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: '%s | AceMinds',
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  category: 'education',
  keywords: [
    'JAMB CBT practice',
    'JAMB past questions',
    'WAEC past questions',
    'NECO past questions',
    'Post-UTME past questions',
    'CBT exam preparation Nigeria',
    'online CBT practice',
    'UTME mock exam',
  ],
  // Let search engines show full snippets and the large share image.
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large', 'max-video-preview': -1 },
  },
  // Pages set their own block (with their own address); this is the fallback for the rest.
  openGraph: { ...og({ title: TITLE, description: DESCRIPTION, path: '/' }), url: undefined },
  // Title, description and image are filled in from each page's Open Graph block.
  twitter: { card: 'summary_large_image' },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { url: '/icons/icon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: '#22356f',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" className={`${dmSans.variable} ${fraunces.variable}`}>
      <head>
        <Script
          strategy="beforeInteractive"
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9117572925263537"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <JsonLd
          data={[
            {
              '@context': 'https://schema.org',
              '@type': 'Organization',
              '@id': `${SITE_URL}/#organization`,
              name: SITE_NAME,
              url: SITE_URL,
              logo: { '@type': 'ImageObject', url: LOGO_URL, width: 512, height: 512 },
              image: OG_IMAGE.url,
              slogan: TAGLINE,
              description: SUMMARY,
              email: SUPPORT_EMAIL,
              areaServed: { '@type': 'Country', name: 'Nigeria' },
              contactPoint: {
                '@type': 'ContactPoint',
                contactType: 'customer support',
                email: SUPPORT_EMAIL,
                areaServed: 'NG',
                availableLanguage: 'English',
              },
            },
            {
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              '@id': `${SITE_URL}/#website`,
              name: SITE_NAME,
              url: SITE_URL,
              description: TAGLINE,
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
