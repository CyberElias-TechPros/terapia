import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/results/', '/admin', '/settings', '/onboarding', '/upgrade'],
      },
    ],
    sitemap: 'https://aceminds.name.ng/sitemap.xml',
  }
}
