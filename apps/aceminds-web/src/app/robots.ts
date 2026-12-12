import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/results/', '/admin', '/settings', '/onboarding', '/upgrade', '/dashboard', '/practice', '/mock', '/progress'],
      },
    ],
    sitemap: 'https://aceminds.name.ng/sitemap.xml',
  }
}
