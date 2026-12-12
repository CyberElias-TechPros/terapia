import type { Metadata } from 'next'

/** Logged-in application pages: never indexed. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return children
}
