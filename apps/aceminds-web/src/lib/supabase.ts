import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string | undefined

export interface Landing {
  /** The visitor arrived from a password-reset email and must choose a new password. */
  recovery: boolean
  /** The visitor arrived from an email link that Supabase rejected (expired, already used). */
  error: string | null
}

/**
 * What the email link that opened this page said. Read once, at import time and BEFORE the
 * client is created: supabase-js consumes and strips the URL fragment as soon as it starts,
 * and its PASSWORD_RECOVERY event can fire before any screen has mounted to hear it.
 */
function readLanding(): Landing {
  if (typeof window === 'undefined') return { recovery: false, error: null }
  try {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const query = new URLSearchParams(window.location.search)
    const get = (k: string) => hash.get(k) ?? query.get(k)
    const failed = get('error_code') || get('error')
    return {
      recovery: get('type') === 'recovery' && !failed,
      error: failed ? get('error_description') || 'Email link is invalid or has expired' : null,
    }
  } catch {
    return { recovery: false, error: null }
  }
}

export const landing: Landing = readLanding()

/** Null when env vars are absent → app runs in local demo mode. */
export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null

export const demoMode = supabase === null
