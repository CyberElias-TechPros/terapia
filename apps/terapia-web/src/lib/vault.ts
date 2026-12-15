/**
 * The passcode lock: turns a person's notes into something unreadable without their passcode.
 *
 * How it works, in plain words:
 *   - The passcode is never stored. A key is worked out from it (PBKDF2, SHA-256, many rounds,
 *     with a random salt) each time the person unlocks, and kept only in memory.
 *   - The notes are sealed with that key (AES-256-GCM). A wrong passcode cannot open them, and
 *     a changed file is detected.
 *   - Everything is done by the browser's own Web Crypto. Nothing is sent anywhere.
 *
 * What it does and does not protect against is written in docs/17-terapia-threat-model.md.
 * In short: it keeps out someone who picks up the phone and opens the browser. A short
 * passcode can be guessed by someone with a copy of the browser's files, time and skill.
 */

/** Rounds of key stretching. Stored with the sealed notes, so it can be raised later. */
export const KDF_ITERATIONS = 600_000
export const MIN_PASSCODE_LENGTH = 6

/** Settings that the lock screen itself needs before the notes are opened. Never private text. */
export interface EnvelopeHint {
  largeText: boolean
  reducedMotion: boolean
}

export interface Envelope {
  v: 1
  kdf: 'PBKDF2-SHA256'
  iterations: number
  /** base64 */
  salt: string
  /** base64 */
  iv: string
  /** base64: the sealed notes */
  data: string
  hint: EnvelopeHint
}

export interface VaultKey {
  key: CryptoKey
  salt: string
  iterations: number
}

const LABEL = new TextEncoder().encode('terapia.v1')

export function vaultAvailable(): boolean {
  return typeof window !== 'undefined' && window.isSecureContext === true && typeof crypto !== 'undefined' && Boolean(crypto.subtle)
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

function fromBase64(text: string) {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function parseEnvelope(text: string | null): Envelope | null {
  if (!text) return null
  try {
    const e = JSON.parse(text) as Partial<Envelope>
    if (e.v !== 1 || e.kdf !== 'PBKDF2-SHA256') return null
    if (typeof e.salt !== 'string' || typeof e.iv !== 'string' || typeof e.data !== 'string') return null
    if (typeof e.iterations !== 'number' || e.iterations < 1000 || e.iterations > 10_000_000) return null
    return {
      v: 1,
      kdf: 'PBKDF2-SHA256',
      iterations: e.iterations,
      salt: e.salt,
      iv: e.iv,
      data: e.data,
      hint: { largeText: Boolean(e.hint?.largeText), reducedMotion: Boolean(e.hint?.reducedMotion) },
    }
  } catch {
    return null
  }
}

async function derive(passcode: string, salt: BufferSource, iterations: number): Promise<CryptoKey> {
  // The same passcode typed on two keyboards should give the same key.
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passcode.normalize('NFKC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

/** A new key for a new passcode, with a fresh random salt. */
export async function newKey(passcode: string): Promise<VaultKey> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return { key: await derive(passcode, salt, KDF_ITERATIONS), salt: toBase64(salt), iterations: KDF_ITERATIONS }
}

/** The key that a passcode gives for notes that are already sealed. */
export async function keyFor(passcode: string, envelope: Envelope): Promise<VaultKey> {
  return { key: await derive(passcode, fromBase64(envelope.salt), envelope.iterations), salt: envelope.salt, iterations: envelope.iterations }
}

export async function seal(k: VaultKey, plain: string, hint: EnvelopeHint): Promise<Envelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: LABEL }, k.key, new TextEncoder().encode(plain))
  return { v: 1, kdf: 'PBKDF2-SHA256', iterations: k.iterations, salt: k.salt, iv: toBase64(iv), data: toBase64(new Uint8Array(sealed)), hint }
}

/** Throws when the key is wrong or the sealed notes were altered. */
export async function open(k: VaultKey, envelope: Envelope): Promise<string> {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(envelope.iv), additionalData: LABEL }, k.key, fromBase64(envelope.data))
  return new TextDecoder().decode(plain)
}
