/** Read one value from the address bar. Safe to call in an effect or an event handler. */
export function queryParam(name: string): string | null {
  if (typeof window === 'undefined') return null
  return new URLSearchParams(window.location.search).get(name)
}

/** Only ever send people to a path on this site. */
export function safeNext(value: string | null, fallback = '/today'): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback
  return value
}
