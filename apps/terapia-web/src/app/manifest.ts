import type { MetadataRoute } from 'next'

/**
 * Lets a person add Terapia to their home screen, where it opens like an app and works
 * without a connection (src/app/sw.js/route.ts). Crisis support has its own shortcut.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Terapia',
    short_name: 'Terapia',
    description: 'Private Christian CBT self-help at your own pace.',
    lang: 'en-NG',
    start_url: '/today',
    scope: '/',
    display: 'standalone',
    background_color: '#F8FAF6',
    theme_color: '#0F5238',
    categories: ['health', 'education', 'lifestyle'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    shortcuts: [
      { name: 'Crisis support', url: '/crisis', description: 'Emergency and helpline contacts' },
      { name: '5-4-3-2-1 grounding', url: '/exercises/grounding' },
      { name: 'Paced breathing', url: '/exercises/breathing' },
    ],
  }
}
