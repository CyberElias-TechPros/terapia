'use client'

/**
 * Everything a person writes in Terapia, kept in this browser on their own device.
 *
 * This first slice has no accounts and no server. Nothing here is sent anywhere: there is no
 * analytics script, no error reporter and no network call that carries these notes. The shapes
 * follow the tables in supabase/terapia/migrations (thought_records, mood_entries,
 * journal_entries, consent_records, lesson_progress, exercise_progress) so that an account
 * with sync can be added later without changing the screens.
 */
import { useSyncExternalStore } from 'react'

export const STORAGE_KEY = 'terapia.v1'

export type ConsentType = 'age_18_plus' | 'wellness_disclaimer' | 'device_storage'

export interface ConsentRecord {
  id: string
  type: ConsentType
  version: string
  grantedAt: string
}

export interface Profile {
  displayName: string
  /** What the person said brought them here. Optional; used only to order suggestions. */
  focus: string[]
  createdAt: string
}

export interface Preferences {
  reducedMotion: boolean
  largeText: boolean
  /** The Bible translation the person last chose. Any value the app does not know falls back to KJV. */
  bibleVersion: string
}

export interface MoodEntry {
  id: string
  emotion: string
  /** 0 (barely there) to 10 (as strong as it gets). */
  intensity: number
  note: string
  occurredAt: string
}

export interface ThoughtRecord {
  id: string
  status: 'draft' | 'complete'
  /** The step the person was on when they last saved (0-based). */
  step: number
  situation: string
  thoughts: string
  /** Thinking patterns the person recognised themselves. Optional. */
  patterns: string[]
  emotions: string[]
  emotionIntensity: number | null
  evidenceFor: string
  evidenceAgainst: string
  balancedThought: string
  reRating: number | null
  occurredAt: string
  createdAt: string
  updatedAt: string
}

export interface JournalEntry {
  id: string
  title: string
  body: string
  tags: string[]
  occurredAt: string
  createdAt: string
  updatedAt: string
}

export interface LessonProgress {
  slug: string
  completedAt: string
}

export interface ExerciseProgress {
  slug: string
  timesCompleted: number
  lastCompletedAt: string
}

export interface AppState {
  version: 1
  profile: Profile | null
  preferences: Preferences
  consents: ConsentRecord[]
  moods: MoodEntry[]
  thoughtRecords: ThoughtRecord[]
  journal: JournalEntry[]
  lessonProgress: LessonProgress[]
  exerciseProgress: ExerciseProgress[]
}

const emptyState = (): AppState => ({
  version: 1,
  profile: null,
  preferences: { reducedMotion: false, largeText: false, bibleVersion: 'KJV' },
  consents: [],
  moods: [],
  thoughtRecords: [],
  journal: [],
  lessonProgress: [],
  exerciseProgress: [],
})

// ---------- reading and writing ----------

let cache: AppState | null = null
let storageWorks = true
const listeners = new Set<() => void>()

const asArray = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])

/** Accept whatever is in storage and return a complete state; never throw on odd data. */
function normalise(raw: unknown): AppState {
  const base = emptyState()
  if (!raw || typeof raw !== 'object') return base
  const r = raw as Partial<AppState>
  return {
    version: 1,
    profile:
      r.profile && typeof r.profile === 'object'
        ? {
            displayName: String(r.profile.displayName ?? ''),
            focus: asArray<string>(r.profile.focus).map(String),
            createdAt: String(r.profile.createdAt ?? new Date().toISOString()),
          }
        : null,
    preferences: {
      reducedMotion: Boolean(r.preferences?.reducedMotion),
      largeText: Boolean(r.preferences?.largeText),
      bibleVersion: typeof r.preferences?.bibleVersion === 'string' ? r.preferences.bibleVersion : 'KJV',
    },
    consents: asArray<ConsentRecord>(r.consents),
    moods: asArray<MoodEntry>(r.moods),
    thoughtRecords: asArray<ThoughtRecord>(r.thoughtRecords),
    journal: asArray<JournalEntry>(r.journal),
    lessonProgress: asArray<LessonProgress>(r.lessonProgress),
    exerciseProgress: asArray<ExerciseProgress>(r.exerciseProgress),
  }
}

function read(): AppState {
  if (cache) return cache
  try {
    const text = window.localStorage.getItem(STORAGE_KEY)
    cache = text ? normalise(JSON.parse(text)) : emptyState()
  } catch {
    // Private windows and locked-down browsers can refuse storage. Carry on in memory and
    // tell the person (see useStorageWorks) rather than lose what they type without a word.
    storageWorks = false
    cache = emptyState()
  }
  return cache
}

function write(next: AppState) {
  cache = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    storageWorks = true
  } catch {
    storageWorks = false
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Another tab changed or cleared the notes: read them again.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== STORAGE_KEY) return
    cache = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** The whole state, or null until the browser has read it (so a screen can wait, not guess). */
export function useAppState(): AppState | null {
  return useSyncExternalStore(
    subscribe,
    () => read(),
    () => null,
  )
}

/** False when this browser refuses to keep anything (for example some private windows). */
export function useStorageWorks(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => {
      read()
      return storageWorks
    },
    () => true,
  )
}

export function getState(): AppState {
  return read()
}

function update(change: (s: AppState) => AppState) {
  write(change(read()))
}

const now = () => new Date().toISOString()

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

// ---------- consent and profile ----------

export const REQUIRED_CONSENTS: ConsentType[] = ['age_18_plus', 'wellness_disclaimer', 'device_storage']

export function hasConsented(s: AppState): boolean {
  return REQUIRED_CONSENTS.every((t) => s.consents.some((c) => c.type === t))
}

export function grantConsents(version: string) {
  const at = now()
  update((s) => ({
    ...s,
    consents: [
      ...s.consents.filter((c) => !REQUIRED_CONSENTS.includes(c.type)),
      ...REQUIRED_CONSENTS.map((type) => ({ id: newId(), type, version, grantedAt: at })),
    ],
    profile: s.profile ?? { displayName: '', focus: [], createdAt: at },
  }))
}

export function saveProfile(patch: Partial<Pick<Profile, 'displayName' | 'focus'>>) {
  update((s) => ({
    ...s,
    profile: { displayName: '', focus: [], createdAt: now(), ...s.profile, ...patch },
  }))
}

export function savePreferences(patch: Partial<Preferences>) {
  update((s) => ({ ...s, preferences: { ...s.preferences, ...patch } }))
}

// ---------- mood ----------

export function addMood(entry: Pick<MoodEntry, 'emotion' | 'intensity' | 'note'>): MoodEntry {
  const saved: MoodEntry = { id: newId(), occurredAt: now(), ...entry, note: entry.note.trim() }
  update((s) => ({ ...s, moods: [saved, ...s.moods] }))
  return saved
}

export function deleteMood(id: string) {
  update((s) => ({ ...s, moods: s.moods.filter((m) => m.id !== id) }))
}

// ---------- thought records ----------

export function blankThoughtRecord(): ThoughtRecord {
  const at = now()
  return {
    id: newId(),
    status: 'draft',
    step: 0,
    situation: '',
    thoughts: '',
    patterns: [],
    emotions: [],
    emotionIntensity: null,
    evidenceFor: '',
    evidenceAgainst: '',
    balancedThought: '',
    reRating: null,
    occurredAt: at,
    createdAt: at,
    updatedAt: at,
  }
}

/** True once the person has put anything at all into the record. */
export function thoughtRecordHasContent(r: ThoughtRecord): boolean {
  return Boolean(
    r.situation.trim() ||
      r.thoughts.trim() ||
      r.evidenceFor.trim() ||
      r.evidenceAgainst.trim() ||
      r.balancedThought.trim() ||
      r.emotions.length ||
      r.patterns.length,
  )
}

/** Save a record. A record with nothing in it is not kept. */
export function saveThoughtRecord(record: ThoughtRecord) {
  const next = { ...record, updatedAt: now() }
  update((s) => {
    const others = s.thoughtRecords.filter((r) => r.id !== record.id)
    if (!thoughtRecordHasContent(next)) return { ...s, thoughtRecords: others }
    return { ...s, thoughtRecords: [next, ...others] }
  })
}

export function deleteThoughtRecord(id: string) {
  update((s) => ({ ...s, thoughtRecords: s.thoughtRecords.filter((r) => r.id !== id) }))
}

// ---------- journal ----------

export function saveJournalEntry(entry: Pick<JournalEntry, 'title' | 'body' | 'tags'> & { id?: string }): JournalEntry {
  const at = now()
  const existing = entry.id ? read().journal.find((j) => j.id === entry.id) : undefined
  const saved: JournalEntry = {
    id: entry.id ?? newId(),
    title: entry.title.trim(),
    body: entry.body,
    tags: [...new Set(entry.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 8),
    occurredAt: existing?.occurredAt ?? at,
    createdAt: existing?.createdAt ?? at,
    updatedAt: at,
  }
  update((s) => ({ ...s, journal: [saved, ...s.journal.filter((j) => j.id !== saved.id)] }))
  return saved
}

export function deleteJournalEntry(id: string) {
  update((s) => ({ ...s, journal: s.journal.filter((j) => j.id !== id) }))
}

// ---------- progress ----------

export function completeLesson(slug: string) {
  update((s) =>
    s.lessonProgress.some((p) => p.slug === slug)
      ? s
      : { ...s, lessonProgress: [...s.lessonProgress, { slug, completedAt: now() }] },
  )
}

export function uncompleteLesson(slug: string) {
  update((s) => ({ ...s, lessonProgress: s.lessonProgress.filter((p) => p.slug !== slug) }))
}

/** Count a finished exercise. Only the count and the date are kept, never what was typed. */
export function completeExercise(slug: string) {
  // Someone who has not been through the welcome screens can still use grounding and
  // breathing; nothing is stored for them.
  if (!hasConsented(read())) return
  update((s) => {
    const found = s.exerciseProgress.find((p) => p.slug === slug)
    const at = now()
    return {
      ...s,
      exerciseProgress: found
        ? s.exerciseProgress.map((p) =>
            p.slug === slug ? { ...p, timesCompleted: p.timesCompleted + 1, lastCompletedAt: at } : p,
          )
        : [...s.exerciseProgress, { slug, timesCompleted: 1, lastCompletedAt: at }],
    }
  })
}

// ---------- export and delete ----------

export interface ExportFile {
  app: 'Terapia'
  format: 1
  exportedAt: string
  note: string
  data: AppState
}

export function buildExport(): ExportFile {
  return {
    app: 'Terapia',
    format: 1,
    exportedAt: now(),
    note: 'Everything Terapia holds about you. It was stored only in the browser this file came from.',
    data: read(),
  }
}

/** Remove every note, setting and consent from this browser. There is no copy anywhere else. */
export function deleteEverything() {
  cache = emptyState()
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* nothing was stored */
  }
  listeners.forEach((l) => l())
}
