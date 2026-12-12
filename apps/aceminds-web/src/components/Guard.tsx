'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '../lib/auth'

type Props = {
  children: React.ReactNode
  requireOnboarding?: boolean
}

/** Client-only auth guard (formerly rendered inside App.tsx's RequireProfile route).
 *  Redirects happen in an effect via the Next router — never during render. */
export default function RequireProfile({ children, requireOnboarding = false }: Props) {
  const { profile, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    if (!profile) {
      router.replace('/login')
    } else if (requireOnboarding && !profile.examType) {
      router.replace('/onboarding')
    }
  }, [loading, profile, requireOnboarding, router])

  if (loading || !profile) return null
  if (requireOnboarding && !profile.examType) return null
  return children
}
