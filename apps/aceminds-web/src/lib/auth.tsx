import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { loadSubjectMaps } from './catalog'
import { getSubject } from './store'

export interface Profile {
  id: string
  fullName: string
  email: string
  examType: string
  /** App subject ids ('eng', 'math', …) — see store.ts. */
  subjects: string[]
  targetScore: number
}

interface AuthState {
  profile: Profile | null
  loading: boolean
  demoMode: boolean
  /** Resolves with `needsEmailConfirmation: true` when the project requires a confirmed email before sign-in. */
  register: (fullName: string, email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  saveOnboarding: (data: Pick<Profile, 'examType' | 'subjects' | 'targetScore'>) => Promise<void>
  /** Update name / target in the database and in memory, so every screen reflects it at once. */
  updateProfile: (data: Partial<Pick<Profile, 'fullName' | 'targetScore'>>) => Promise<void>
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

/**
 * `profiles.subjects` holds subject row UUIDs; the app uses short ids. Unknown values are
 * dropped (e.g. a subject later removed from the catalogue) rather than shown as raw UUIDs.
 */
async function subjectsFromDb(stored: unknown): Promise<string[]> {
  if (!Array.isArray(stored) || stored.length === 0) return []
  const values = stored.map(String)
  // Tolerate app ids stored directly (text[] column) as well as UUIDs.
  if (values.every((v) => getSubject(v))) return values
  try {
    const { appIdByUuid } = await loadSubjectMaps()
    return values
      .map((v) => appIdByUuid.get(v) ?? (getSubject(v) ? v : null))
      .filter((v): v is string => v !== null)
  } catch {
    return []
  }
}

async function subjectsToDb(ids: string[]): Promise<string[]> {
  const { uuidByAppId } = await loadSubjectMaps()
  const missing = ids.filter((id) => !uuidByAppId.has(id))
  if (missing.length) {
    const names = missing.map((id) => getSubject(id)?.name ?? id).join(', ')
    throw new Error(`Not available yet: ${names}. Remove ${missing.length > 1 ? 'them' : 'it'} and try again.`)
  }
  return ids.map((id) => uuidByAppId.get(id) as string)
}

/** Build the app profile for a signed-in user (the row is created by a signup trigger). */
async function loadProfile(user: User, fallbackName?: string): Promise<Profile> {
  const { data } = await supabase!
    .from('profiles')
    .select('full_name, email, exam_type, subjects, target_score')
    .eq('id', user.id)
    .maybeSingle()
  return {
    id: user.id,
    fullName: data?.full_name || fallbackName || user.email?.split('@')[0] || 'Student',
    email: data?.email || user.email || '',
    examType: data?.exam_type ?? '',
    subjects: await subjectsFromDb(data?.subjects),
    targetScore: data?.target_score ?? 0,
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
    let alive = true
    sb.auth
      .getSession()
      .then(async ({ data: { session } }) => {
        if (session?.user) {
          const p = await loadProfile(session.user)
          if (alive) setProfile(p)
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoading(false)
      })
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      if (!session) setProfile(null)
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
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
        return { needsEmailConfirmation: false }
      }
      const { data, error } = await supabase!.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      })
      if (error) throw error
      // No session = the project requires email confirmation before the first sign-in.
      if (!data.session?.user) return { needsEmailConfirmation: true }
      // Signed in straight away: set the profile so the onboarding guard lets the user through.
      setProfile(await loadProfile(data.session.user, fullName))
      return { needsEmailConfirmation: false }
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
      const { data, error } = await supabase!.auth.signInWithPassword({ email, password })
      if (error) throw error
      if (data.user) setProfile(await loadProfile(data.user))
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
      if (!profile) throw new Error('You need to be signed in to save your exam setup.')
      const next = { ...profile, ...data }
      if (demoMode) {
        localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(next))
      } else {
        // Awaited on purpose: the caller navigates away on success, so a failed write
        // must surface as an error instead of silently dropping the learner's choices.
        const { error } = await supabase!.from('profiles').upsert({
          id: profile.id,
          full_name: profile.fullName,
          email: profile.email,
          exam_type: data.examType,
          subjects: await subjectsToDb(data.subjects),
          target_score: data.targetScore,
          onboarded: true,
        })
        if (error) throw new Error(error.message)
      }
      setProfile(next)
    }

    const updateProfile = async (data: Partial<Pick<Profile, 'fullName' | 'targetScore'>>) => {
      if (!profile) throw new Error('You need to be signed in.')
      const next = { ...profile, ...data }
      if (demoMode) {
        localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(next))
      } else {
        const { error } = await supabase!
          .from('profiles')
          .update({ full_name: next.fullName, target_score: next.targetScore })
          .eq('id', profile.id)
        if (error) throw new Error(error.message)
      }
      setProfile(next)
    }

    return { profile, loading, demoMode, register, login, logout, saveOnboarding, updateProfile }
  }, [profile, loading, demoMode])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
