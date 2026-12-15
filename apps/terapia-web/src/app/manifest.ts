import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Terapia',
    short_name: 'Terapia',
    description: 'Private CBT self-help at your own pace.',
    start_url: '/today',
    display: 'standalone',
    background_color: '#F8FAF6',
    theme_color: '#0F5238',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  }
}
