import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import Script from 'next/script'
import './globals.css'
import Providers from './Providers'
import { Header } from '../components/Header'
import { Footer } from '../components/Footer'
import { Notices } from '../components/Notices'
import { IS_LIVE, SITE_NAME, SITE_URL, SUMMARY } from '../lib/site'

// Fonts are served from this site (no request to a font service), which also keeps the
// content policy in next.config.mjs to "this site only".
const heading = localFont({
  src: [
    { path: '../../node_modules/@fontsource-variable/gelasio/files/gelasio-latin-wght-normal.woff2', weight: '400 700', style: 'normal' },
    { path: '../../node_modules/@fontsource-variable/gelasio/files/gelasio-latin-wght-italic.woff2', weight: '400 700', style: 'italic' },
  ],
  display: 'swap',
  variable: '--font-heading',
  fallback: ['Georgia', 'serif'],
})

const body = localFont({
  src: [
    { path: '../../node_modules/@fontsource/pt-sans/files/pt-sans-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../../node_modules/@fontsource/pt-sans/files/pt-sans-latin-400-italic.woff2', weight: '400', style: 'italic' },
    { path: '../../node_modules/@fontsource/pt-sans/files/pt-sans-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-body',
  fallback: ['system-ui', 'sans-serif'],
})

const mono = localFont({
  src: [{ path: '../../node_modules/@fontsource-variable/spline-sans-mono/files/spline-sans-mono-latin-wght-normal.woff2', weight: '300 700', style: 'normal' }],
  display: 'swap',
  variable: '--font-mono',
  fallback: ['ui-monospace', 'monospace'],
})

const TITLE = 'Terapia: private CBT self-help at your own pace'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: '%s | Terapia' },
  description: SUMMARY,
  applicationName: SITE_NAME,
  category: 'health',
  // A test copy asks not to be listed (src/lib/site.ts).
  robots: IS_LIVE ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { type: 'website', siteName: SITE_NAME, title: TITLE, description: SUMMARY, locale: 'en_NG' },
  twitter: { card: 'summary' },
  icons: { icon: [{ url: '/icon.svg', type: 'image/svg+xml' }], apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }] },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: 'default' },
  // Notes are private: ask browsers and apps not to guess phone numbers out of them.
  formatDetection: { telephone: false, email: false, address: false },
  referrer: 'no-referrer',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#F8FAF6',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" className={`${heading.variable} ${body.variable} ${mono.variable}`}>
      <head>
        <Script
          strategy="beforeInteractive"
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9117572925263537"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to the main content
        </a>
        <Providers>
          <Header />
          <Notices />
          {children}
          <Footer />
        </Providers>
      </body>
    </html>
  )
}
