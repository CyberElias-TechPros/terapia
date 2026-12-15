'use client'

/**
 * Everything a person writes in Terapia, kept in this browser on their own device.
 *
 * This first slice has no accounts and no server. Nothing here is sent anywhere: there is no
 * analytics script, no error reporter and no network call that carries these notes. The shapes
 * follow the tables in supabase/terapia/migrations (thought_records, mood_entries,
 * journal_entries, consent_records, lesson_progress, exercise_progress) so that an account
 * with sync can be added later without changing the screens.
 *
 * Small steps, problem solving and the plan for harder days have no table yet; they are kept
 * in the same place and in the same file a person can download.
 *
 * A person can put a passcode on their notes (Settings). Then the notes are sealed (see
 * vault.ts): this file keeps the key in memory only, shows a lock screen until the passcode
 * is given again, and never writes readable notes while the lock is on.
 */
import { useSyncExternalStore } from 'react'
import { keyFor, newKey, open, parseEnvelope, seal, vaultAvailable, type Envelope, type VaultKey } from './vault'

/** Where the notes are kept when there is no passcode lock: readable text. */
export const STORAGE_KEY = 'terapia.v1'
/** Where the notes are kept when the passcode lock is on: sealed, unreadable without the passcode. */
export const LOCKED_KEY = 'terapia.v1.locked'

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

export type StepKind = '' | 'achievement' | 'pleasure' | 'connection'
export type StepStatus = 'planned' | 'done' | 'partly' | 'not_done'
export type StepAfter = '' | 'worse' | 'same' | 'little_better' | 'better'

/** One small, planned action (lesson "Doing a little before you feel like it"). */
export interface SmallStep {
  id: string
  what: string
  /** When and where, in the person's own words. Not a date: nothing is ever "overdue". */
  when: string
  kind: StepKind
  status: StepStatus
  /** How the person felt afterwards compared with before. Their own word, never a score. */
  after: StepAfter
  noticed: string
  /** The problem-solving record this step came from, if any. */
  problemId: string | null
  lookedBackAt: string | null
  createdAt: string
  updatedAt: string
}

export interface ProblemOption {
  id: string
  text: string
  good: string
  hard: string
}

/** One problem worked through step by step (lesson "Solving a problem step by step"). */
export interface ProblemRecord {
  id: string
  status: 'draft' | 'complete'
  /** The step the person was on when they last saved (0-based). */
  step: number
  problem: string
  options: ProblemOption[]
  chosenOptionId: string | null
  firstStep: string
  firstStepWhen: string
  /** The small step made from "my first step", once the person finishes. */
  stepId: string | null
  /** Written later: what happened when they tried it. */
  outcome: string
  createdAt: string
  updatedAt: string
}

export interface PlanContact {
  id: string
  name: string
  phone: string
}

/** The person's own plan for harder days (lesson "Your own plan for harder days"). */
export interface Plan {
  earlySigns: string
  helps: string
  worsens: string
  contacts: PlanContact[]
  moreHelp: string
  updatedAt: string | null
}

export interface AppState {
  version: 1
  profile: Profile | null
  preferences: Preferences
  consents: ConsentRecord[]
  moods: MoodEntry[]
  thoughtRecords: ThoughtRecord[]
  journal: JournalEntry[]
  steps: SmallStep[]
  problems: ProblemRecord[]
  plan: Plan
  lessonProgress: LessonProgress[]
  /** Lessons the person has kept to come back to, newest first. */
  savedLessons: string[]
  exerciseProgress: ExerciseProgress[]
}

const emptyPlan = (): Plan => ({ earlySigns: '', helps: '', worsens: '', contacts: [], moreHelp: '', updatedAt: null })

const emptyState = (): AppState => ({
  version: 1,
  profile: null,
  preferences: { reducedMotion: false, largeText: false, bibleVersion: 'KJV' },
  consents: [],
  moods: [],
  thoughtRecords: [],
  journal: [],
  steps: [],
  problems: [],
  plan: emptyPlan(),
  lessonProgress: [],
  savedLessons: [],
  exerciseProgress: [],
})

const now = () => new Date().toISOString()

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

// ---------- cleaning whatever is found in storage or in a file ----------
//
// Nothing read from storage or from a restored file is trusted to have the right shape: an
// older build, a hand-edited file or a damaged entry must never break a screen. Every record
// is rebuilt field by field, and anything that is not what it should be becomes empty.

const LONG = 4000
const MAX_RECORDS = 5000
export const MAX_OPTIONS = 8
export const MAX_CONTACTS = 5

const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v)
const text = (v: unknown, max = LONG): string => (typeof v === 'string' ? v.slice(0, max) : '')
const moment = (v: unknown, fallback: string): string => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : fallback)
const momentOrNull = (v: unknown): string | null => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null)
const rating = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.min(10, Math.max(0, Math.round(v))) : null)
const words = (v: unknown, maxItems: number, maxLength: number): string[] =>
  asArray(v)
    .filter((x): x is string => typeof x === 'string')
    .map((x) => x.slice(0, maxLength))
    .slice(0, maxItems)
const idOf = (v: unknown): string => (typeof v === 'string' && v ? v.slice(0, 80) : newId())
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback)

function records<T extends { id: string }>(v: unknown, clean: (o: Record<string, unknown>, at: string) => T): T[] {
  const at = now()
  const seen = new Set<string>()
  const out: T[] = []
  for (const item of asArray(v).slice(0, MAX_RECORDS)) {
    if (!isObject(item)) continue
    const cleaned = clean(item, at)
    if (seen.has(cleaned.id)) continue
    seen.add(cleaned.id)
    out.push(cleaned)
  }
  return out
}

const CONSENT_TYPES: readonly ConsentType[] = ['age_18_plus', 'wellness_disclaimer', 'device_storage']

const cleanConsent = (o: Record<string, unknown>, at: string): ConsentRecord | null =>
  CONSENT_TYPES.includes(o.type as ConsentType) ? { id: idOf(o.id), type: o.type as ConsentType, version: text(o.version, 40), grantedAt: moment(o.grantedAt, at) } : null

const cleanMood = (o: Record<string, unknown>, at: string): MoodEntry => ({
  id: idOf(o.id),
  emotion: text(o.emotion, 60),
  intensity: rating(o.intensity) ?? 5,
  note: text(o.note, 500),
  occurredAt: moment(o.occurredAt, at),
})

const cleanThoughtRecord = (o: Record<string, unknown>, at: string): ThoughtRecord => ({
  id: idOf(o.id),
  status: oneOf(o.status, ['draft', 'complete'] as const, 'draft'),
  step: typeof o.step === 'number' && Number.isFinite(o.step) ? Math.min(7, Math.max(0, Math.round(o.step))) : 0,
  situation: text(o.situation),
  thoughts: text(o.thoughts),
  patterns: words(o.patterns, 20, 60),
  emotions: words(o.emotions, 20, 60),
  emotionIntensity: rating(o.emotionIntensity),
  evidenceFor: text(o.evidenceFor),
  evidenceAgainst: text(o.evidenceAgainst),
  balancedThought: text(o.balancedThought),
  reRating: rating(o.reRating),
  occurredAt: moment(o.occurredAt, at),
  createdAt: moment(o.createdAt, at),
  updatedAt: moment(o.updatedAt, at),
})

const cleanJournalEntry = (o: Record<string, unknown>, at: string): JournalEntry => ({
  id: idOf(o.id),
  title: text(o.title, 120),
  body: text(o.body, 20000),
  tags: words(o.tags, 8, 40),
  occurredAt: moment(o.occurredAt, at),
  createdAt: moment(o.createdAt, at),
  updatedAt: moment(o.updatedAt, at),
})

const cleanStep = (o: Record<string, unknown>, at: string): SmallStep => ({
  id: idOf(o.id),
  what: text(o.what, 300),
  when: text(o.when, 200),
  kind: oneOf(o.kind, ['', 'achievement', 'pleasure', 'connection'] as const, ''),
  status: oneOf(o.status, ['planned', 'done', 'partly', 'not_done'] as const, 'planned'),
  after: oneOf(o.after, ['', 'worse', 'same', 'little_better', 'better'] as const, ''),
  noticed: text(o.noticed, 1000),
  problemId: typeof o.problemId === 'string' && o.problemId ? o.problemId.slice(0, 80) : null,
  lookedBackAt: momentOrNull(o.lookedBackAt),
  createdAt: moment(o.createdAt, at),
  updatedAt: moment(o.updatedAt, at),
})

const cleanOption = (o: Record<string, unknown>): ProblemOption => ({ id: idOf(o.id), text: text(o.text, 300), good: text(o.good, 500), hard: text(o.hard, 500) })

const cleanProblem = (o: Record<string, unknown>, at: string): ProblemRecord => {
  const options = records(o.options, cleanOption).slice(0, MAX_OPTIONS)
  const chosen = typeof o.chosenOptionId === 'string' && options.some((x) => x.id === o.chosenOptionId) ? o.chosenOptionId : null
  return {
    id: idOf(o.id),
    status: oneOf(o.status, ['draft', 'complete'] as const, 'draft'),
    step: typeof o.step === 'number' && Number.isFinite(o.step) ? Math.min(5, Math.max(0, Math.round(o.step))) : 0,
    problem: text(o.problem, 500),
    options,
    chosenOptionId: chosen,
    firstStep: text(o.firstStep, 300),
    firstStepWhen: text(o.firstStepWhen, 200),
    stepId: typeof o.stepId === 'string' && o.stepId ? o.stepId.slice(0, 80) : null,
    outcome: text(o.outcome, 2000),
    createdAt: moment(o.createdAt, at),
    updatedAt: moment(o.updatedAt, at),
  }
}

const cleanContact = (o: Record<string, unknown>): PlanContact => ({ id: idOf(o.id), name: text(o.name, 60), phone: text(o.phone, 30) })

function cleanPlan(v: unknown): Plan {
  if (!isObject(v)) return emptyPlan()
  return {
    earlySigns: text(v.earlySigns, 2000),
    helps: text(v.helps, 2000),
    worsens: text(v.worsens, 2000),
    contacts: records(v.contacts, cleanContact).slice(0, MAX_CONTACTS),
    moreHelp: text(v.moreHelp, 2000),
    updatedAt: momentOrNull(v.updatedAt),
  }
}

/** Accept whatever is in storage and return a complete state; never throw on odd data. */
function normalise(raw: unknown): AppState {
  const base = emptyState()
  if (!isObject(raw)) return base
  const at = now()
  const profile = isObject(raw.profile)
    ? { displayName: text(raw.profile.displayName, 40), focus: words(raw.profile.focus, 20, 60), createdAt: moment(raw.profile.createdAt, at) }
    : null
  const preferences = isObject(raw.preferences) ? raw.preferences : {}
  const consents: ConsentRecord[] = []
  for (const item of asArray(raw.consents)) {
    const c = isObject(item) ? cleanConsent(item, at) : null
    if (c) consents.push(c)
  }
  const lessonProgress: LessonProgress[] = []
  for (const item of asArray(raw.lessonProgress)) {
    if (isObject(item) && typeof item.slug === 'string' && item.slug && !lessonProgress.some((p) => p.slug === item.slug)) {
      lessonProgress.push({ slug: item.slug.slice(0, 80), completedAt: moment(item.completedAt, at) })
    }
  }
  const savedLessons: string[] = []
  for (const item of asArray(raw.savedLessons)) {
    if (typeof item === 'string' && item && !savedLessons.includes(item) && savedLessons.length < 100) savedLessons.push(item.slice(0, 80))
  }
  const exerciseProgress: ExerciseProgress[] = []
  for (const item of asArray(raw.exerciseProgress)) {
    if (isObject(item) && typeof item.slug === 'string' && item.slug && !exerciseProgress.some((p) => p.slug === item.slug)) {
      const times = typeof item.timesCompleted === 'number' && Number.isFinite(item.timesCompleted) ? Math.max(0, Math.round(item.timesCompleted)) : 0
      exerciseProgress.push({ slug: item.slug.slice(0, 80), timesCompleted: times, lastCompletedAt: moment(item.lastCompletedAt, at) })
    }
  }
  return {
    version: 1,
    profile,
    preferences: {
      reducedMotion: Boolean(preferences.reducedMotion),
      largeText: Boolean(preferences.largeText),
      bibleVersion: typeof preferences.bibleVersion === 'string' ? preferences.bibleVersion.slice(0, 12) : 'KJV',
    },
    consents,
    moods: records(raw.moods, cleanMood),
    thoughtRecords: records(raw.thoughtRecords, cleanThoughtRecord),
    journal: records(raw.journal, cleanJournalEntry),
    steps: records(raw.steps, cleanStep),
    problems: records(raw.problems, cleanProblem),
    plan: cleanPlan(raw.plan),
    lessonProgress,
    savedLessons,
    exerciseProgress,
  }
}

// ---------- reading and writing ----------

export type LockStatus = 'none' | 'locked' | 'unlocked'

let cache: AppState | null = null
let storageWorks = true
let lockStatus: LockStatus = 'none'
/** The key for sealed notes. In memory only, and only while the notes are unlocked. */
let vaultKey: VaultKey | null = null
/** Goes up whenever older sealed copies must not be written any more (delete, lock off, new passcode). */
let epoch = 0
/** The newest save waiting to be sealed; older ones are skipped. */
let saveCount = 0
let sealing: Promise<void> = Promise.resolve()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

const getItem = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function read(): AppState {
  if (cache) return cache
  try {
    const envelope = parseEnvelope(window.localStorage.getItem(LOCKED_KEY))
    if (envelope) {
      // If a readable copy is lying beside the sealed one (the page closed part of the way
      // through switching the lock on or off), the two hold the same notes. Keep the sealed one.
      window.localStorage.removeItem(STORAGE_KEY)
      lockStatus = 'locked'
      vaultKey = null
      const blank = emptyState()
      cache = { ...blank, preferences: { ...blank.preferences, ...envelope.hint } }
      return cache
    }
    lockStatus = 'none'
    const stored = window.localStorage.getItem(STORAGE_KEY)
    let parsed: unknown = null
    try {
      parsed = stored ? JSON.parse(stored) : null
    } catch {
      parsed = null
    }
    cache = normalise(parsed)
  } catch {
    // Private windows and locked-down browsers can refuse storage. Carry on in memory and
    // tell the person (see useStorageWorks) rather than lose what they type without a word.
    storageWorks = false
    lockStatus = 'none'
    cache = emptyState()
  }
  return cache
}

const hintOf = (s: AppState) => ({ largeText: s.preferences.largeText, reducedMotion: s.preferences.reducedMotion })

/** Seal a snapshot and store it. Saves are done one after another, newest wins. */
function sealSoon(snapshot: AppState, k: VaultKey) {
  const mine = ++saveCount
  const started = epoch
  sealing = sealing.then(async () => {
    if (mine !== saveCount || started !== epoch) return
    try {
      const envelope = await seal(k, JSON.stringify(snapshot), hintOf(snapshot))
      if (started !== epoch) return
      window.localStorage.setItem(LOCKED_KEY, JSON.stringify(envelope))
      if (!storageWorks) {
        storageWorks = true
        emit()
      }
    } catch {
      if (storageWorks) {
        storageWorks = false
        emit()
      }
    }
  })
}

function write(next: AppState) {
  // Locked: the notes on this device are sealed and this page cannot read them. Writing now
  // would replace them with an empty set, so nothing is written until they are unlocked.
  if (lockStatus === 'locked') return
  cache = next
  if (lockStatus === 'unlocked' && vaultKey) {
    sealSoon(next, vaultKey)
  } else {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      storageWorks = true
    } catch {
      storageWorks = false
    }
  }
  emit()
}

/** Another tab changed, locked, unlocked or cleared the notes: read them again. */
async function reloadFromStorage() {
  const envelope = parseEnvelope(getItem(LOCKED_KEY))
  if (envelope && vaultKey && envelope.salt === vaultKey.salt) {
    try {
      const data = normalise(JSON.parse(await open(vaultKey, envelope)))
      cache = data
      lockStatus = 'unlocked'
      emit()
      return
    } catch {
      /* a different passcode now: fall through to locked */
    }
  }
  vaultKey = null
  cache = null
  emit()
}

let listening = false
function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!listening) {
    listening = true
    window.addEventListener('storage', (e: StorageEvent) => {
      if (e.key !== null && e.key !== STORAGE_KEY && e.key !== LOCKED_KEY) return
      void reloadFromStorage()
    })
  }
  return () => {
    listeners.delete(listener)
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

/**
 * 'none': no passcode. 'locked': the notes are sealed and the passcode is needed.
 * 'unlocked': a passcode is set and has been given. null until the browser has been read.
 */
export function useLockStatus(): LockStatus | null {
  return useSyncExternalStore<LockStatus | null>(
    subscribe,
    () => {
      read()
      return lockStatus
    },
    () => null,
  )
}

export function getState(): AppState {
  return read()
}

function update(change: (s: AppState) => AppState) {
  write(change(read()))
}

// ---------- the passcode lock ----------

/** The lock needs the browser's Web Crypto, which is only there on a secure (https) page. */
export const lockAvailable = (): boolean => vaultAvailable()

/**
 * Put a passcode on the notes, or replace the passcode while they are unlocked. The readable
 * copy is removed only after the sealed copy has been written and proved to open.
 */
export async function setPasscode(passcode: string): Promise<void> {
  read()
  if (lockStatus === 'locked') throw new Error('locked')
  const k = await newKey(passcode)
  // What is on screen may change while the key is being worked out, so seal the latest.
  const snapshot = read()
  const plain = JSON.stringify(snapshot)
  const envelope = await seal(k, plain, hintOf(snapshot))
  if ((await open(k, envelope)) !== plain) throw new Error('The sealed copy did not open')
  epoch += 1
  window.localStorage.setItem(LOCKED_KEY, JSON.stringify(envelope))
  window.localStorage.removeItem(STORAGE_KEY)
  vaultKey = k
  lockStatus = 'unlocked'
  if (cache && cache !== snapshot) sealSoon(cache, k)
  emit()
}

/** True when the passcode opens the sealed notes. Does not change anything. */
async function passcodeOpens(passcode: string): Promise<{ key: VaultKey; envelope: Envelope; plain: string } | null> {
  const envelope = parseEnvelope(getItem(LOCKED_KEY))
  if (!envelope) return null
  try {
    const key = await keyFor(passcode, envelope)
    return { key, envelope, plain: await open(key, envelope) }
  } catch {
    return null
  }
}

/** Open the notes with the passcode. False when the passcode is not the right one. */
export async function unlock(passcode: string): Promise<boolean> {
  // A save that was still being sealed when the notes were locked finishes first.
  await sealing
  const opened = await passcodeOpens(passcode)
  if (!opened) return false
  let data: AppState
  try {
    data = normalise(JSON.parse(opened.plain))
  } catch {
    return false
  }
  vaultKey = opened.key
  cache = data
  lockStatus = 'unlocked'
  emit()
  return true
}

/** Close the notes again. Anything still being saved is finished first. */
export function lockNow() {
  if (lockStatus !== 'unlocked') return
  // The saves already queued hold their own copy of the key and the notes, so they finish.
  vaultKey = null
  cache = null
  emit()
}

/** Take the passcode off. Asks for the passcode again, so a borrowed, unlocked phone is not enough. */
export async function removePasscode(passcode: string): Promise<boolean> {
  if (lockStatus !== 'unlocked' || !cache) return false
  if (!(await passcodeOpens(passcode))) return false
  const snapshot = read()
  epoch += 1
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
  window.localStorage.removeItem(LOCKED_KEY)
  vaultKey = null
  lockStatus = 'none'
  emit()
  return true
}

/** Replace the passcode. False when the current passcode is not the right one. */
export async function changePasscode(current: string, next: string): Promise<boolean> {
  if (lockStatus !== 'unlocked') return false
  if (!(await passcodeOpens(current))) return false
  await setPasscode(next)
  return true
}

/** For the tests and for "finish saving before the page goes": resolves when nothing is waiting to be sealed. */
export const savesSettled = (): Promise<void> => sealing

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

// ---------- small steps ----------

export function addStep(input: { what: string; when: string; kind: StepKind; problemId?: string | null }): SmallStep {
  const at = now()
  const saved: SmallStep = {
    id: newId(),
    what: input.what.trim().slice(0, 300),
    when: input.when.trim().slice(0, 200),
    kind: input.kind,
    status: 'planned',
    after: '',
    noticed: '',
    problemId: input.problemId ?? null,
    lookedBackAt: null,
    createdAt: at,
    updatedAt: at,
  }
  update((s) => ({ ...s, steps: [saved, ...s.steps] }))
  return saved
}

/** Record how a step went. "Not this time" is as welcome an answer as "done". */
export function lookBackOnStep(id: string, result: { status: Exclude<StepStatus, 'planned'>; after: StepAfter; noticed: string }) {
  const at = now()
  update((s) => ({
    ...s,
    steps: s.steps.map((x) => (x.id === id ? { ...x, status: result.status, after: result.after, noticed: result.noticed.trim().slice(0, 1000), lookedBackAt: at, updatedAt: at } : x)),
  }))
}

/** Put a step back to "planned", for example to try it again or to correct a look-back. */
export function reopenStep(id: string) {
  update((s) => ({ ...s, steps: s.steps.map((x) => (x.id === id ? { ...x, status: 'planned', after: '', noticed: '', lookedBackAt: null, updatedAt: now() } : x)) }))
}

export function deleteStep(id: string) {
  update((s) => ({
    ...s,
    steps: s.steps.filter((x) => x.id !== id),
    problems: s.problems.map((p) => (p.stepId === id ? { ...p, stepId: null } : p)),
  }))
}

// ---------- problem solving ----------

export function blankProblem(): ProblemRecord {
  const at = now()
  return { id: newId(), status: 'draft', step: 0, problem: '', options: [], chosenOptionId: null, firstStep: '', firstStepWhen: '', stepId: null, outcome: '', createdAt: at, updatedAt: at }
}

/** True once the person has put anything at all into the record. */
export function problemHasContent(p: ProblemRecord): boolean {
  return Boolean(p.problem.trim() || p.firstStep.trim() || p.outcome.trim() || p.options.some((o) => o.text.trim() || o.good.trim() || o.hard.trim()))
}

/** Save a record. A record with nothing in it is not kept. */
export function saveProblem(record: ProblemRecord) {
  const next = { ...record, updatedAt: now() }
  update((s) => {
    const others = s.problems.filter((p) => p.id !== record.id)
    if (!problemHasContent(next)) return { ...s, problems: others }
    return { ...s, problems: [next, ...others] }
  })
}

/**
 * Finish a problem record. If the person wrote a first step, it becomes a small step on
 * their list (once), so that looking back on it is one tap away.
 */
export function finishProblem(record: ProblemRecord): ProblemRecord {
  const at = now()
  let done: ProblemRecord = { ...record, status: 'complete', step: 5, updatedAt: at }
  update((s) => {
    let steps = s.steps
    const alreadyMade = done.stepId !== null && steps.some((x) => x.id === done.stepId)
    if (!alreadyMade && done.firstStep.trim()) {
      const made: SmallStep = {
        id: newId(),
        what: done.firstStep.trim().slice(0, 300),
        when: done.firstStepWhen.trim().slice(0, 200),
        kind: '',
        status: 'planned',
        after: '',
        noticed: '',
        problemId: done.id,
        lookedBackAt: null,
        createdAt: at,
        updatedAt: at,
      }
      steps = [made, ...steps]
      done = { ...done, stepId: made.id }
    }
    return { ...s, steps, problems: [done, ...s.problems.filter((p) => p.id !== done.id)] }
  })
  return done
}

export function deleteProblem(id: string) {
  update((s) => ({
    ...s,
    problems: s.problems.filter((p) => p.id !== id),
    steps: s.steps.map((x) => (x.problemId === id ? { ...x, problemId: null } : x)),
  }))
}

// ---------- the plan for harder days ----------

export function planHasContent(plan: Plan): boolean {
  return Boolean(plan.earlySigns.trim() || plan.helps.trim() || plan.worsens.trim() || plan.moreHelp.trim() || plan.contacts.some((c) => c.name.trim() || c.phone.trim()))
}

export function savePlan(plan: Omit<Plan, 'updatedAt'>) {
  update((s) => ({ ...s, plan: { ...plan, contacts: plan.contacts.slice(0, MAX_CONTACTS), updatedAt: now() } }))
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

/** Keep a lesson to come back to, or stop keeping it. */
export function keepLesson(slug: string, keep: boolean) {
  update((s) => ({ ...s, savedLessons: keep ? [slug, ...s.savedLessons.filter((x) => x !== slug)] : s.savedLessons.filter((x) => x !== slug) }))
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

// ---------- download, restore and delete ----------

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
    note: 'Everything Terapia holds about you. It was stored only in the browser this file came from. To put it back, open Terapia, go to Settings and choose "Restore from a file".',
    data: read(),
  }
}

export type ReadFileResult = { ok: true; data: AppState; exportedAt: string | null } | { ok: false; reason: 'not_json' | 'not_terapia' }

/** Read a file made by "Download my data". Anything else is refused, and nothing is changed. */
export function readExportFile(contents: string): ReadFileResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(contents)
  } catch {
    return { ok: false, reason: 'not_json' }
  }
  if (!isObject(parsed) || parsed.app !== 'Terapia' || parsed.format !== 1 || !isObject(parsed.data)) return { ok: false, reason: 'not_terapia' }
  return { ok: true, data: normalise(parsed.data), exportedAt: momentOrNull(parsed.exportedAt) }
}

export interface RestoreSummary {
  thoughtRecords: number
  moods: number
  journal: number
  steps: number
  problems: number
  plan: boolean
  lessons: number
}

/** Add what is new, and take the newer copy of anything that is in both places. */
function mergeById<T extends { id: string; updatedAt?: string }>(here: T[], incoming: T[]): { merged: T[]; changed: number } {
  const byId = new Map(here.map((x) => [x.id, x]))
  let changed = 0
  for (const item of incoming) {
    const existing = byId.get(item.id)
    if (!existing) {
      byId.set(item.id, item)
      changed += 1
    } else if (item.updatedAt && existing.updatedAt && item.updatedAt > existing.updatedAt) {
      byId.set(item.id, item)
      changed += 1
    }
  }
  return { merged: [...byId.values()], changed }
}

/**
 * Bring back the notes from a downloaded file. Nothing already on this device is removed:
 * notes that are only in the file are added, and where a note is in both places the one
 * changed most recently is kept. The name, settings and agreement on this device stay.
 */
export function restoreFromFile(data: AppState): RestoreSummary {
  const s = read()
  const thoughtRecords = mergeById(s.thoughtRecords, data.thoughtRecords)
  const moods = mergeById(s.moods, data.moods)
  const journal = mergeById(s.journal, data.journal)
  const steps = mergeById(s.steps, data.steps)
  const problems = mergeById(s.problems, data.problems)
  const takePlan = planHasContent(data.plan) && (!planHasContent(s.plan) || (data.plan.updatedAt ?? '') > (s.plan.updatedAt ?? ''))
  const lessonProgress = [...s.lessonProgress]
  let lessons = 0
  for (const p of data.lessonProgress) {
    if (!lessonProgress.some((x) => x.slug === p.slug)) {
      lessonProgress.push(p)
      lessons += 1
    }
  }
  const exerciseProgress = [...s.exerciseProgress]
  for (const p of data.exerciseProgress) {
    const i = exerciseProgress.findIndex((x) => x.slug === p.slug)
    if (i === -1) exerciseProgress.push(p)
    else if (p.timesCompleted > exerciseProgress[i].timesCompleted) exerciseProgress[i] = p
  }
  const newest = <T extends { occurredAt?: string; updatedAt?: string }>(list: T[]) =>
    [...list].sort((a, b) => (b.updatedAt ?? b.occurredAt ?? '').localeCompare(a.updatedAt ?? a.occurredAt ?? ''))
  write({
    ...s,
    profile: s.profile && !s.profile.displayName && data.profile?.displayName ? { ...s.profile, displayName: data.profile.displayName } : s.profile,
    thoughtRecords: newest(thoughtRecords.merged),
    moods: [...moods.merged].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)),
    journal: newest(journal.merged),
    steps: newest(steps.merged),
    problems: newest(problems.merged),
    plan: takePlan ? data.plan : s.plan,
    lessonProgress,
    savedLessons: [...s.savedLessons, ...data.savedLessons.filter((x) => !s.savedLessons.includes(x))],
    exerciseProgress,
  })
  return { thoughtRecords: thoughtRecords.changed, moods: moods.changed, journal: journal.changed, steps: steps.changed, problems: problems.changed, plan: takePlan, lessons }
}

/**
 * Remove every note, setting and consent from this browser, and the passcode with them.
 * There is no copy anywhere else.
 */
export function deleteEverything() {
  epoch += 1
  vaultKey = null
  lockStatus = 'none'
  cache = emptyState()
  try {
    window.localStorage.removeItem(STORAGE_KEY)
    window.localStorage.removeItem(LOCKED_KEY)
  } catch {
    /* nothing was stored */
  }
  emit()
}
