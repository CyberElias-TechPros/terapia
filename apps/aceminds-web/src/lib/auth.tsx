'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { landing, supabase } from './supabase'
import { loadSubjectMaps } from './catalog'
import { getSubject } from './store'
import { setStorageScope } from './progress'
import { deleteAccount as deleteAccountRemote, setUnauthorizedHandler } from './cbt'

export interface Profile {
  id: string
  fullName: string
  email: string
  examType: string
  /** App subject ids ('eng', 'math', …) — see store.ts. */
  subjects: string[]
  targetScore: number
}

/** An auth failure with a stable `code` the screens can branch on. */
export class AuthError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = 'AuthError'
    this.code = code
  }
}

/**
 * Supabase's raw auth messages ("Invalid login credentials", "Failed to fetch") are written
 * for developers. Map the ones a learner can actually hit to something they can act on.
 */
export function toAuthError(e: unknown): AuthError {
  if (e instanceof AuthError) return e
  const raw = e instanceof Error ? e.message : String(e ?? '')
  const code = String((e as { code?: unknown } | null)?.code ?? '')
  const m = raw.toLowerCase()
  if (code === 'email_not_confirmed' || m.includes('email not confirmed')) {
    return new AuthError('email_not_confirmed', 'Confirm your email first — open the link we sent you, then log in.')
  }
  if (code === 'invalid_credentials' || m.includes('invalid login credentials')) {
    return new AuthError('invalid_credentials', 'Wrong email or password. Check both and try again.')
  }
  if (code === 'user_already_exists' || m.includes('already registered') || m.includes('already been registered')) {
    return new AuthError('user_exists', 'An account with this email already exists. Log in instead.')
  }
  if (code === 'weak_password' || m.includes('password should') || m.includes('weak password')) {
    return new AuthError('weak_password', 'Choose a stronger password — at least 8 characters, not a common word.')
  }
  if (code === 'same_password' || m.includes('different from the old password')) {
    return new AuthError('same_password', 'That is already your password. Choose a different one.')
  }
  if (code.includes('rate_limit') || m.includes('rate limit') || m.includes('security purposes') || m.includes('too many')) {
    return new AuthError('rate_limited', 'Too many attempts. Wait a minute, then try again.')
  }
  if (code === 'signup_disabled' || m.includes('signups not allowed')) {
    return new AuthError('signup_disabled', 'New registrations are paused at the moment. Please try again later.')
  }
  if (code === 'otp_expired' || (m.includes('link') && (m.includes('expired') || m.includes('invalid')))) {
    return new AuthError('link_expired', 'That link has expired or was already used. Ask for a new one.')
  }
  if (m.includes('session missing') || m.includes('not authenticated') || m.includes('jwt expired')) {
    return new AuthError('no_session', 'Your session has ended. Please sign in again.')
  }
  if (m.includes('failed to fetch') || m.includes('networkerror') || m.includes('network request failed') || m.includes('load failed')) {
    return new AuthError('network', "We couldn't reach AceMinds. Check your connection and try again.")
  }
  return new AuthError(code || 'error', raw || 'Something went wrong. Please try again.')
}

interface AuthState {
  profile: Profile | null
  loading: boolean
  demoMode: boolean
  /** The account exists but its profile could not be loaded (usually a dropped connection). */
  loadError: string | null
  /** Retry loading the signed-in account after `loadError`. */
  reload: () => Promise<void>
  /** Reviewer/admin role, resolved server-side (`is_admin()`); only decides what the menu shows. */
  isAdmin: boolean
  /** True after the learner opened a password-reset link: they must choose a new password. */
  recovery: boolean
  /** Resolves with `needsEmailConfirmation: true` when the project requires a confirmed email before sign-in. */
  register: (fullName: string, email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  saveOnboarding: (data: Pick<Profile, 'examType' | 'subjects' | 'targetScore'>) => Promise<void>
  /** Update name / target in the database and in memory, so every screen reflects it at once. */
  updateProfile: (data: Partial<Pick<Profile, 'fullName' | 'targetScore'>>) => Promise<void>
  /** Email a password-reset link. Resolves even when the address is unknown (no account probing). */
  requestPasswordReset: (email: string) => Promise<void>
  changePassword: (newPassword: string) => Promise<void>
  resendConfirmation: (email: string) => Promise<void>
  /** Permanently delete the signed-in account and its study history, then sign out. */
  deleteAccount: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

const DEMO_PROFILE_KEY = 'aceminds.demo.profile'
const DEMO_PASSWORDS_KEY = 'aceminds.demo.passwords'

const DEMO_ACCOUNTS_KEY = 'aceminds.demo.accounts'

/** Every demo account made in this browser, by email, so signing out never loses one. */
function readDemoAccounts(): Record<string, Profile> {
  try {
    const parsed = JSON.parse(localStorage.getItem(DEMO_ACCOUNTS_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, Profile>) : {}
  } catch {
    return {}
  }
}

/** Save the signed-in demo profile, and its copy in the list of demo accounts. */
function writeDemoProfile(p: Profile): void {
  localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(p))
  const accounts = readDemoAccounts()
  accounts[p.email.trim().toLowerCase()] = p
  localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(accounts))
}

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
  const { data, error } = await supabase!
    .from('profiles')
    .select('full_name, email, exam_type, subjects, target_score')
    .eq('id', user.id)
    .maybeSingle()
  // A failed read must not look like "no exam chosen yet": that would send an established
  // learner back through onboarding and overwrite their setup.
  if (error) throw toAuthError(error)
  return {
    id: user.id,
    fullName: data?.full_name || fallbackName || user.email?.split('@')[0] || 'Student',
    email: data?.email || user.email || '',
    examType: data?.exam_type ?? '',
    subjects: await subjectsFromDb(data?.subjects),
    targetScore: data?.target_score ?? 0,
  }
}

function readDemoPasswords(): Record<string, string> {
  try {
    const parsed = JSON.parse(localStorage.getItem(DEMO_PASSWORDS_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {}
  } catch {
    return {}
  }
}

const cleanEmail = (email: string) => email.trim().toLowerCase()

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfileState] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [recovery, setRecovery] = useState(landing.recovery)
  const demoMode = supabase === null
  /** Id of the account currently shown, readable from event handlers without re-subscribing. */
  const currentId = useRef<string | null>(null)
  /** One profile load per account at a time (login and the auth event both ask for it). */
  const inflight = useRef(new Map<string, Promise<Profile | null>>())

  const setProfile = useCallback((p: Profile | null) => {
    currentId.current = p?.id ?? null
    // Before the state change, so the first render for this account reads its own storage.
    setStorageScope(p?.id ?? null)
    if (!p) setIsAdmin(false)
    setProfileState(p)
  }, [])

  /** Load (or reload) the account behind a session. Never throws: failures land in `loadError`. */
  const adopt = useCallback(
    (user: User, fallbackName?: string): Promise<Profile | null> => {
      const running = inflight.current.get(user.id)
      if (running) return running
      const job = (async () => {
        try {
          const p = await loadProfile(user, fallbackName)
          setLoadError(null)
          setProfile(p)
          // Decides menu visibility only — every admin read/write is enforced by RLS.
          void Promise.resolve(supabase!.rpc('is_admin'))
            .then(({ data }) => {
              if (currentId.current === user.id) setIsAdmin(data === true)
            })
            .catch(() => undefined)
          return p
        } catch (e) {
          setLoadError(toAuthError(e).message)
          return null
        } finally {
          inflight.current.delete(user.id)
        }
      })()
      inflight.current.set(user.id, job)
      return job
    },
    [setProfile],
  )

  const reload = useCallback(async () => {
    const sb = supabase
    if (!sb) return
    setLoading(true)
    try {
      const { data } = await sb.auth.getSession()
      if (data.session?.user) await adopt(data.session.user)
      else {
        setLoadError(null)
        setProfile(null)
      }
    } catch (e) {
      setLoadError(toAuthError(e).message)
    } finally {
      setLoading(false)
    }
  }, [adopt, setProfile])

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
        if (session?.user && alive) await adopt(session.user)
      })
      .catch((e) => {
        if (alive) setLoadError(toAuthError(e).message)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (!session) {
        setLoadError(null)
        setRecovery(false)
        setProfile(null)
        return
      }
      // A session that appeared without going through this tab's login form: an email
      // confirmation or reset link, or a sign-in in another tab. Load its account.
      // (Deferred: Supabase must not be called from inside its own auth callback.)
      if (session.user.id !== currentId.current && event !== 'INITIAL_SESSION') {
        const user = session.user
        setTimeout(() => {
          if (alive && user.id !== currentId.current) void adopt(user)
        }, 0)
      }
    })
    // The server rejected our token (signed out elsewhere, account removed): drop the session
    // so the guard sends the learner to the login screen instead of failing on every request.
    setUnauthorizedHandler(() => {
      void sb.auth.signOut({ scope: 'local' }).catch(() => undefined)
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
      setUnauthorizedHandler(null)
    }
  }, [adopt, setProfile])

  // Keep tabs in step in demo mode too (sign-out in one tab signs out the others).
  useEffect(() => {
    if (!demoMode) return
    const onStorage = (e: StorageEvent) => {
      if (e.key === DEMO_PROFILE_KEY) setProfile(readDemoProfile())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [demoMode, setProfile])

  const value = useMemo<AuthState>(() => {
    const register = async (rawName: string, rawEmail: string, password: string) => {
      const fullName = rawName.trim().replace(/\s+/g, ' ')
      const email = cleanEmail(rawEmail)
      if (demoMode) {
        const passwords = readDemoPasswords()
        if (passwords[email] && readDemoAccounts()[email]) {
          throw new AuthError('user_exists', 'An account with this email already exists. Log in instead.')
        }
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
        writeDemoProfile(p)
        setProfile(p)
        return { needsEmailConfirmation: false }
      }
      const { data, error } = await supabase!.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          // Where the confirmation link lands (must be in the project's redirect allowlist).
          emailRedirectTo: `${window.location.origin}/login?confirmed=1`,
        },
      })
      if (error) throw toAuthError(error)
      // With confirmation on, Supabase answers a duplicate sign-up with a look-alike user that
      // has no identities and sends no email. Saying "we sent a link" would strand the learner.
      if (data.user && !data.session && (data.user.identities?.length ?? 0) === 0) {
        throw new AuthError('user_exists', 'An account with this email already exists. Log in instead.')
      }
      // No session = the project requires email confirmation before the first sign-in.
      if (!data.session?.user) return { needsEmailConfirmation: true }
      // Signed in straight away: set the profile so the onboarding guard lets the user through.
      const p = await adopt(data.session.user, fullName)
      if (!p) throw new AuthError('profile_load', 'Your account was created, but we could not load it. Log in to continue.')
      return { needsEmailConfirmation: false }
    }

    const login = async (rawEmail: string, password: string) => {
      const email = cleanEmail(rawEmail)
      if (demoMode) {
        const passwords = readDemoPasswords()
        if (passwords[email] !== password) throw new AuthError('invalid_credentials', 'Wrong email or password. Check both and try again.')
        const p = readDemoAccounts()[email]
        if (!p) {
          throw new AuthError('no_demo_account', 'No demo account for this email in this browser. Register first.')
        }
        writeDemoProfile(p)
        setProfile(p)
        return
      }
      const { data, error } = await supabase!.auth.signInWithPassword({ email, password })
      if (error) throw toAuthError(error)
      if (data.user) {
        const p = await adopt(data.user)
        if (!p) throw new AuthError('profile_load', "You're signed in, but we couldn't load your account. Check your connection and try again.")
      }
    }

    const logout = async () => {
      if (demoMode) {
        localStorage.removeItem(DEMO_PROFILE_KEY)
        setProfile(null)
        return
      }
      // Sign out locally even if the network call fails — "Sign out" must always work.
      await supabase!.auth.signOut().catch(() => undefined)
      setRecovery(false)
      setLoadError(null)
      setProfile(null)
    }

    const saveOnboarding = async (data: Pick<Profile, 'examType' | 'subjects' | 'targetScore'>) => {
      if (!profile) throw new Error('You need to be signed in to save your exam setup.')
      const next = { ...profile, ...data }
      if (demoMode) {
        writeDemoProfile(next)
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
        if (error) throw toAuthError(error)
      }
      setProfile(next)
    }

    const updateProfile = async (data: Partial<Pick<Profile, 'fullName' | 'targetScore'>>) => {
      if (!profile) throw new Error('You need to be signed in.')
      const next = { ...profile, ...data }
      if (demoMode) {
        writeDemoProfile(next)
      } else {
        const { error } = await supabase!
          .from('profiles')
          .update({ full_name: next.fullName, target_score: next.targetScore })
          .eq('id', profile.id)
        if (error) throw toAuthError(error)
      }
      setProfile(next)
    }

    const requestPasswordReset = async (rawEmail: string) => {
      const email = cleanEmail(rawEmail)
      if (demoMode) {
        throw new AuthError(
          'demo',
          'Demo accounts live only in this browser, so there is no email to send. Register again with the same address to start over.',
        )
      }
      const { error } = await supabase!.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset`,
      })
      if (error) throw toAuthError(error)
    }

    const changePassword = async (newPassword: string) => {
      if (demoMode) {
        if (!profile) throw new AuthError('no_session', 'Your session has ended. Please sign in again.')
        const passwords = readDemoPasswords()
        passwords[cleanEmail(profile.email)] = newPassword
        localStorage.setItem(DEMO_PASSWORDS_KEY, JSON.stringify(passwords))
        return
      }
      const { error } = await supabase!.auth.updateUser({ password: newPassword })
      if (error) throw toAuthError(error)
      setRecovery(false)
    }

    const resendConfirmation = async (rawEmail: string) => {
      if (demoMode) return
      const { error } = await supabase!.auth.resend({
        type: 'signup',
        email: cleanEmail(rawEmail),
        options: { emailRedirectTo: `${window.location.origin}/login?confirmed=1` },
      })
      if (error) throw toAuthError(error)
    }

    const deleteAccount = async () => {
      if (!profile) throw new AuthError('no_session', 'Your session has ended. Please sign in again.')
      if (demoMode) {
        const passwords = readDemoPasswords()
        delete passwords[cleanEmail(profile.email)]
        localStorage.setItem(DEMO_PASSWORDS_KEY, JSON.stringify(passwords))
        const accounts = readDemoAccounts()
        delete accounts[cleanEmail(profile.email)]
        localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(accounts))
        localStorage.removeItem(DEMO_PROFILE_KEY)
        setProfile(null)
        return
      }
      await deleteAccountRemote(profile.email)
      await supabase!.auth.signOut({ scope: 'local' }).catch(() => undefined)
      setProfile(null)
    }

    return {
      profile,
      loading,
      demoMode,
      loadError,
      reload,
      isAdmin,
      recovery,
      register,
      login,
      logout,
      saveOnboarding,
      updateProfile,
      requestPasswordReset,
      changePassword,
      resendConfirmation,
      deleteAccount,
    }
  }, [profile, loading, demoMode, loadError, reload, isAdmin, recovery, adopt, setProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
