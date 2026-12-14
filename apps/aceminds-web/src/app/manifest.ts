import type { MetadataRoute } from 'next'
import { SITE_NAME, TAGLINE } from '../lib/site'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — ${TAGLINE}`,
    short_name: SITE_NAME,
    description: 'Past questions, timed practice and full mock exams for JAMB UTME, WAEC, NECO and Post-UTME.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    lang: 'en-NG',
    background_color: '#ffffff',
    theme_color: '#22356f',
    categories: ['education'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
