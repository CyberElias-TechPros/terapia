import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from './supabase'

export interface Profile {
  id: string
  fullName: string
  email: string
  examType: string
  subjects: string[]
  targetScore: number
}

interface AuthState {
  profile: Profile | null
  loading: boolean
  demoMode: boolean
  register: (fullName: string, email: string, password: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  saveOnboarding: (data: Pick<Profile, 'examType' | 'subjects' | 'targetScore'>) => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

const DEMO_PROFILE_KEY = 'aceminds.demo.profile'
const DEMO_PASSWORDS_KEY = 'aceminds.demo.passwords'

function readDemoProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(DEMO_PROFILE_KEY)
    return raw ? (JSON.parse(raw) as Profile) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const demoMode = supabase === null

  useEffect(() => {
    const sb = supabase
    if (!sb) {
      setProfile(readDemoProfile())
      setLoading(false)
      return
    }
    sb.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const { data } = await sb
          .from('profiles')
          .select('full_name, email, exam_type, subjects, target_score')
          .eq('id', session.user.id)
          .maybeSingle()
        setProfile({
          id: session.user.id,
          fullName: data?.full_name ?? session.user.email ?? 'Student',
          email: data?.email ?? session.user.email ?? '',
          examType: data?.exam_type ?? '',
          subjects: data?.subjects ?? [],
          targetScore: data?.target_score ?? 0,
        })
      }
      setLoading(false)
    })
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      if (!session) setProfile(null)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const value = useMemo<AuthState>(() => {
    const register = async (fullName: string, email: string, password: string) => {
      if (demoMode) {
        const passwords = JSON.parse(localStorage.getItem(DEMO_PASSWORDS_KEY) ?? '{}')
        if (passwords[email]) throw new Error('An account with this email already exists.')
        passwords[email] = password
        localStorage.setItem(DEMO_PASSWORDS_KEY, JSON.stringify(passwords))
        const p: Profile = {
          id: `demo-${Date.now()}`,
          fullName,
          email,
          examType: '',
          subjects: [],
          targetScore: 0,
        }
        localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(p))
        setProfile(p)
        return
      }
      const { error } = await supabase!.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
      if (error) throw error
    }

    const login = async (email: string, password: string) => {
      if (demoMode) {
        const passwords = JSON.parse(localStorage.getItem(DEMO_PASSWORDS_KEY) ?? '{}')
        if (passwords[email] !== password) throw new Error('Invalid email or password.')
        const p = readDemoProfile()
        if (!p || p.email !== email) throw new Error('No local demo account found. Please register first.')
        setProfile(p)
        return
      }
      const { error } = await supabase!.auth.signInWithPassword({ email, password })
      if (error) throw error
      const { data: { session } } = await supabase!.auth.getSession()
      const uid = session?.user.id
      if (!uid) return
      const { data } = await supabase!
        .from('profiles')
        .select('full_name, email, exam_type, subjects, target_score')
        .eq('id', uid)
        .maybeSingle()
      setProfile(
        data
          ? {
              id: uid,
              fullName: data.full_name || session.user.email || 'Student',
              email: data.email || session.user.email || '',
              examType: data.exam_type ?? '',
              subjects: data.subjects ?? [],
              targetScore: data.target_score ?? 0,
            }
          : {
              id: uid,
              fullName: session.user.email?.split('@')[0] ?? 'Student',
              email: session.user.email ?? '',
              examType: '',
              subjects: [],
              targetScore: 0,
            },
      )
    }

    const logout = async () => {
      if (demoMode) {
        localStorage.removeItem(DEMO_PROFILE_KEY)
        setProfile(null)
        return
      }
      await supabase!.auth.signOut()
      setProfile(null)
    }

    const saveOnboarding = async (data: Pick<Profile, 'examType' | 'subjects' | 'targetScore'>) => {
      setProfile((prev) => {
        if (!prev) return prev
        const next = { ...prev, ...data }
        if (demoMode) localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(next))
        else {
          supabase!
            .from('profiles')
            .upsert({
              id: prev.id,
              full_name: prev.fullName,
              email: prev.email,
              exam_type: data.examType,
              subjects: data.subjects,
              target_score: data.targetScore,
            })
            .then(() => undefined)
        }
        return next
      })
    }

    return { profile, loading, demoMode, register, login, logout, saveOnboarding }
  }, [profile, loading, demoMode])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
