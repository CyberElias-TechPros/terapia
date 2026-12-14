import type { MetadataRoute } from 'next'
import { SITE_URL } from '../lib/site'

// Signed-in screens: nothing there is useful to a search engine or an AI assistant.
const PRIVATE = ['/results/', '/admin', '/settings', '/onboarding', '/upgrade', '/dashboard', '/practice', '/mock', '/progress', '/mistakes', '/reset']

// AI search and assistant crawlers, named so that the welcome is explicit: a crawler that
// finds its own name follows that group and ignores "*", so each one repeats the same rules.
// The public pages hold no question content (that needs an account), so there is nothing
// here we would rather they did not read.
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'Amazonbot',
  'meta-externalagent',
  'DuckAssistBot',
  'MistralAI-User',
  'CCBot',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: '/', disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
