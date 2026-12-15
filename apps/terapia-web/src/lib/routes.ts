import { LESSONS } from './content'

/** Pages anyone can open, with no welcome steps. Search engines may list these. */
export const PUBLIC_PAGES = ['/', '/about', '/privacy', '/terms', '/help', '/crisis', '/exercises/grounding', '/exercises/breathing']

/** The private screens: behind the welcome steps (and the passcode, if one is set). Never listed. */
export const PRIVATE_PAGES = ['/today', '/learn', '/tools', '/thought-records', '/thought-records/write', '/steps', '/problems', '/problems/write', '/plan', '/journal', '/mood', '/settings']

/** The first part of every private address, for robots.txt. */
export const PRIVATE_PREFIXES = ['/today', '/learn', '/tools', '/thought-records', '/steps', '/problems', '/plan', '/journal', '/mood', '/settings', '/welcome', '/offline']

/**
 * Every page kept on the device for use without a connection. Crisis support comes first, so
 * that it is saved even when the connection drops part of the way through.
 */
export const OFFLINE_PAGES = [
  '/crisis',
  '/offline',
  '/exercises/grounding',
  '/exercises/breathing',
  ...PRIVATE_PAGES,
  ...LESSONS.map((l) => `/learn/${l.slug}`),
  '/welcome',
  ...PUBLIC_PAGES.filter((p) => p !== '/crisis' && !p.startsWith('/exercises/')),
]

/** Small files the pages need that are not part of the build's own numbered files. */
export const OFFLINE_FILES = ['/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png']
