// Exam-board-independent content (docs/01-aceminds-prd.md §3–4)
// Board → Exam Type → Subject → Topic → Question. No hardcoded engines.

export interface ExamBoard {
  id: string
  name: string
  code: string
}

/** How a learner's goal is expressed for an exam (UTME = aggregate /400, others = %). */
export interface TargetSpec {
  min: number
  max: number
  step: number
  default: number
  unit: 'score' | 'percent'
  hint: string
}

export interface ExamType {
  /** Stable app id — stored in `profiles.exam_type`. */
  id: string
  boardId: string
  /** `exam_boards.code` / `exam_types.code` in the database (used to read live availability). */
  boardCode: string
  code: string
  name: string
  /** Short UI label, e.g. "JAMB UTME". */
  label: string
  /** Public hub slug: /topics/<slug>. */
  slug: string
  /**
   * Static default only. The live switch is `exam_types.available` in the database
   * (see `lib/catalog.ts`) so an exam goes on sale when its content is ready — no redeploy.
   */
  available: boolean
  subjectIds: string[]
  requiredSubjectIds: string[]
  minSubjects: number
  maxSubjects: number
  /** Subject display-name overrides for this board (e.g. ENG is "English Language" at SSCE). */
  subjectNames?: Record<string, string>
  target: TargetSpec
  subjectHint: string
  blurb: string
}

export interface Subject {
  /** Stable app id — stored in `profiles.subjects`. The first eight are legacy ids; never rename. */
  id: string
  name: string
  /** `subjects.code` in the database. */
  code: string
}

export interface Topic {
  id: string
  subjectId: string
  name: string
}

export interface Question {
  id: string
  subjectId: string
  topicId: string
  type: 'mcq' | 'multiple-response'
  difficulty: 1 | 2 | 3
  year: number
  source: string
  stem: string
  options: string[]
  correctIndex: number
  explanation: string
  /** Diagrams shown with the question. The live bank sends these from the server. */
  pictures?: { url: string; alt: string }[]
}

export const EXAM_BOARDS: ExamBoard[] = [
  { id: 'jamb', name: 'Joint Admissions & Matriculation Board', code: 'JAMB' },
  { id: 'waec', name: 'West African Examinations Council', code: 'WAEC' },
  { id: 'neco', name: 'National Examinations Council', code: 'NECO' },
  { id: 'uni', name: 'Universities (Post-UTME and course papers)', code: 'UNI' },
]

/**
 * Subject catalogue. Codes mirror `subjects.code` in the database.
 * Anything not listed here is hidden from students and from the public topic pages, so
 * every subject that holds questions must be listed. The university course papers that
 * were imported under leftover codes (BFN, BI0, BUS, GEN) are filed under `UNC` and `GST`
 * by `supabase/aceminds/ops/bank-repair.sql`; WAEC `IRS` joins `ISL`.
 */
export const SUBJECTS: Subject[] = [
  // legacy ids (in existing profiles) — id differs from the lowercase code for math/che
  { id: 'eng', name: 'Use of English', code: 'ENG' },
  { id: 'math', name: 'Mathematics', code: 'MTH' },
  { id: 'phy', name: 'Physics', code: 'PHY' },
  { id: 'che', name: 'Chemistry', code: 'CHM' },
  { id: 'bio', name: 'Biology', code: 'BIO' },
  { id: 'eco', name: 'Economics', code: 'ECO' },
  { id: 'gov', name: 'Government', code: 'GOV' },
  { id: 'lit', name: 'Literature-in-English', code: 'LIT' },
  // id === lowercase code from here on
  { id: 'acc', name: 'Principles of Accounts', code: 'ACC' },
  { id: 'agr', name: 'Agricultural Science', code: 'AGR' },
  { id: 'ara', name: 'Arabic', code: 'ARA' },
  { id: 'art', name: 'Fine Art', code: 'ART' },
  { id: 'civ', name: 'Civic Education', code: 'CIV' },
  { id: 'com', name: 'Commerce', code: 'COM' },
  { id: 'crk', name: 'Christian Religious Studies', code: 'CRK' },
  { id: 'cst', name: 'Computer Studies', code: 'CST' },
  { id: 'fre', name: 'French', code: 'FRE' },
  { id: 'geo', name: 'Geography', code: 'GEO' },
  { id: 'hau', name: 'Hausa', code: 'HAU' },
  { id: 'hec', name: 'Home Economics', code: 'HEC' },
  { id: 'his', name: 'History', code: 'HIS' },
  { id: 'igb', name: 'Igbo', code: 'IGB' },
  { id: 'ins', name: 'Insurance', code: 'INS' },
  { id: 'isl', name: 'Islamic Studies', code: 'ISL' },
  { id: 'mus', name: 'Music', code: 'MUS' },
  { id: 'phe', name: 'Physical & Health Education', code: 'PHE' },
  { id: 'yor', name: 'Yoruba', code: 'YOR' },
  { id: 'putme', name: 'Post-UTME General Paper', code: 'PUTME' },
  // University courses
  { id: 'gst', name: 'General Studies (GST)', code: 'GST' },
  { id: 'unc', name: 'University Course Papers', code: 'UNC' },
]

/** University course subjects — offered only by the University courses exam. */
const UNIVERSITY_IDS = ['gst', 'unc']
const ALL_IDS = SUBJECTS.map((s) => s.id).filter((id) => !UNIVERSITY_IDS.includes(id))
/** UTME: the 25 subjects JAMB examines (no Civic Education / Insurance). */
const UTME_IDS = ALL_IDS.filter((id) => !['civ', 'ins', 'putme'].includes(id))
/** SSCE (WAEC & NECO): every school subject in the bank except the Post-UTME paper. */
const SSCE_IDS = ALL_IDS.filter((id) => id !== 'putme')

const PERCENT_TARGET: TargetSpec = {
  min: 40,
  max: 100,
  step: 5,
  default: 70,
  unit: 'percent',
  hint: 'Your goal for practice and mock scores, as a percentage. Adjust anytime.',
}

const SSCE_RULES = {
  subjectIds: SSCE_IDS,
  requiredSubjectIds: ['eng', 'math'],
  minSubjects: 5,
  maxSubjects: 9,
  subjectNames: { eng: 'English Language' },
  target: PERCENT_TARGET,
  subjectHint: 'English Language and Mathematics are compulsory. Add the other subjects you are sitting — 5 to 9 in total.',
}

export const EXAM_TYPES: ExamType[] = [
  {
    id: 'utme',
    boardId: 'jamb',
    boardCode: 'JAMB',
    code: 'UTME',
    name: 'UTME',
    label: 'JAMB UTME',
    slug: 'jamb',
    available: true,
    subjectIds: UTME_IDS,
    requiredSubjectIds: ['eng'],
    minSubjects: 4,
    maxSubjects: 4,
    target: {
      min: 100,
      max: 400,
      step: 5,
      default: 250,
      unit: 'score',
      hint: 'Out of 400 — UTME scores are reported this way. Aim high; adjust anytime.',
    },
    subjectHint: 'Use of English is compulsory. Pick the 3 other subjects for your course — 4 in total.',
    blurb: 'Computer-based test for university, polytechnic and college admission.',
  },
  {
    id: 'ssce',
    boardId: 'waec',
    boardCode: 'WAEC',
    code: 'SSCE',
    name: 'SSCE',
    label: 'WAEC SSCE',
    slug: 'waec',
    available: true,
    ...SSCE_RULES,
    blurb: 'West African Senior School Certificate objective papers.',
  },
  {
    id: 'neco-ssce',
    boardId: 'neco',
    boardCode: 'NECO',
    code: 'SSCE',
    name: 'SSCE',
    label: 'NECO SSCE',
    slug: 'neco',
    available: true,
    ...SSCE_RULES,
    blurb: 'National Examinations Council senior certificate objective papers.',
  },
  {
    id: 'postutme',
    boardId: 'uni',
    boardCode: 'UNI',
    code: 'PUTME',
    name: 'Post-UTME',
    label: 'Post-UTME',
    slug: 'post-utme',
    available: true,
    subjectIds: ['putme', ...UTME_IDS],
    requiredSubjectIds: ['putme'],
    minSubjects: 1,
    maxSubjects: 5,
    target: PERCENT_TARGET,
    subjectHint: 'The general screening paper is included. Add your UTME subjects for extra practice — up to 5 in total.',
    blurb: 'University screening tests taken after UTME. Formats vary by school.',
  },
  {
    id: 'university',
    boardId: 'uni',
    boardCode: 'UNI',
    code: 'UGRAD',
    name: 'University courses',
    label: 'University courses',
    slug: 'university',
    available: true,
    subjectIds: UNIVERSITY_IDS,
    requiredSubjectIds: [],
    minSubjects: 1,
    maxSubjects: 2,
    target: PERCENT_TARGET,
    subjectHint: 'Choose General Studies (GST), University Course Papers, or both.',
    blurb: 'GST and NOUN course papers for undergraduates — general studies, business, banking and biology.',
  },
]

export const DEFAULT_EXAM_ID = 'utme'

/** Exam config for a stored `profiles.exam_type` value (unknown/legacy values fall back to UTME). */
export function getExam(id: string | null | undefined): ExamType {
  return EXAM_TYPES.find((e) => e.id === id) ?? EXAM_TYPES[0]
}

export function getExamBySlug(slug: string): ExamType | undefined {
  return EXAM_TYPES.find((e) => e.slug === slug.toLowerCase())
}

export function getSubject(id: string | null | undefined): Subject | undefined {
  return SUBJECTS.find((s) => s.id === id)
}

export function getSubjectByCode(code: string | null | undefined): Subject | undefined {
  if (!code) return undefined
  const c = code.toLowerCase()
  return SUBJECTS.find((s) => s.code.toLowerCase() === c)
}

/** Subject name as the given board calls it. */
export function subjectName(subject: Subject, exam?: ExamType): string {
  return exam?.subjectNames?.[subject.id] ?? subject.name
}

/** The exam's subject list, in catalogue order. */
export function subjectsForExam(exam: ExamType): Subject[] {
  return SUBJECTS.filter((s) => exam.subjectIds.includes(s.id))
}

/** "250/400" for UTME, "70%" for percentage-based exams. */
export function formatTarget(exam: ExamType, value: number): string {
  return exam.target.unit === 'score' ? `${value}/${exam.target.max}` : `${value}%`
}

export interface PaperScore {
  subjectCode: string
  correct: number
  total: number
}

/**
 * UTME is reported out of 400: four papers, each scaled to 100. Returns that score for a
 * full four-paper UTME mock and null for anything else. It is an estimate — JAMB's own
 * scaling is not public.
 */
export function scoreOutOf400(exam: ExamType, papers: PaperScore[] | undefined | null): number | null {
  if (exam.id !== 'utme' || !papers) return null
  const sat = papers.filter((p) => p.total > 0)
  if (sat.length !== 4 || sat.some((p) => p.subjectCode === 'MISC')) return null
  return sat.reduce((sum, p) => sum + Math.round((p.correct / p.total) * 100), 0)
}

/** A mock's headline mark: out of 400 for a full UTME mock, otherwise a percentage. */
export function mockMark(
  exam: ExamType,
  result: { score: number; total: number; breakdown?: PaperScore[] | null },
): { value: number; max: number; unit: 'score' | 'percent' } {
  const scaled = scoreOutOf400(exam, result.breakdown)
  if (scaled !== null) return { value: scaled, max: 400, unit: 'score' }
  return { value: result.total > 0 ? Math.round((result.score / result.total) * 100) : 0, max: 100, unit: 'percent' }
}

/**
 * How a mock compares with the one before it: "Up 14 marks", "Down 6 points", "Same score".
 * Null when the two cannot be compared (one is out of 400 and the other a percentage).
 */
export function mockChange(
  exam: ExamType,
  current: { score: number; total: number; breakdown?: PaperScore[] | null },
  previous: { score: number; total: number; breakdown?: PaperScore[] | null } | null | undefined,
): { delta: number; text: string } | null {
  if (!previous || previous.total <= 0 || current.total <= 0) return null
  const now = mockMark(exam, current)
  const before = mockMark(exam, previous)
  if (now.unit !== before.unit) return null
  const delta = now.value - before.value
  const size = Math.abs(delta)
  const unit = now.unit === 'score' ? `mark${size === 1 ? '' : 's'}` : `point${size === 1 ? '' : 's'}`
  return { delta, text: delta === 0 ? 'Same score' : `${delta > 0 ? 'Up' : 'Down'} ${size} ${unit}` }
}

/**
 * Validate a subject selection against an exam's rules.
 * Returns a human-readable problem, or null when the selection is valid.
 */
export function validateSubjects(exam: ExamType, ids: string[]): string | null {
  const unique = Array.from(new Set(ids))
  const unknown = unique.filter((id) => !exam.subjectIds.includes(id))
  if (unknown.length) return `${exam.label} does not offer: ${unknown.join(', ')}.`
  const missing = exam.requiredSubjectIds.filter((id) => !unique.includes(id))
  if (missing.length) {
    const names = missing.map((id) => {
      const s = getSubject(id)
      return s ? subjectName(s, exam) : id
    })
    return `${names.join(' and ')} ${missing.length > 1 ? 'are' : 'is'} compulsory for ${exam.label}.`
  }
  if (exam.minSubjects === exam.maxSubjects && unique.length !== exam.minSubjects) {
    return `Choose exactly ${exam.minSubjects} subjects for ${exam.label} (you have ${unique.length}).`
  }
  if (unique.length < exam.minSubjects) {
    return `Choose at least ${exam.minSubjects} subject${exam.minSubjects === 1 ? '' : 's'} for ${exam.label} (you have ${unique.length}).`
  }
  if (unique.length > exam.maxSubjects) {
    return `Choose at most ${exam.maxSubjects} subjects for ${exam.label} (you have ${unique.length}).`
  }
  return null
}

export const TOPICS: Topic[] = [
  { id: 'eng-comp', subjectId: 'eng', name: 'Comprehension' },
  { id: 'eng-lec', subjectId: 'eng', name: 'Lexis & Structure' },
  { id: 'eng-oral', subjectId: 'eng', name: 'Oral English' },
  { id: 'math-alc', subjectId: 'math', name: 'Algebra' },
  { id: 'math-geo', subjectId: 'math', name: 'Geometry' },
  { id: 'math-sta', subjectId: 'math', name: 'Statistics' },
  { id: 'phy-mec', subjectId: 'phy', name: 'Mechanics' },
  { id: 'phy-ele', subjectId: 'phy', name: 'Electricity & Magnetism' },
  { id: 'che-oro', subjectId: 'che', name: 'Organic Chemistry' },
  { id: 'che-phy', subjectId: 'che', name: 'Physical Chemistry' },
  { id: 'bio-cell', subjectId: 'bio', name: 'Cell Biology' },
  { id: 'bio-eco', subjectId: 'bio', name: 'Ecology' },
  { id: 'eco-mic', subjectId: 'eco', name: 'Microeconomics' },
  { id: 'eco-mac', subjectId: 'eco', name: 'Macroeconomics' },
  { id: 'gov-inst', subjectId: 'gov', name: 'Nigerian Institutions' },
  { id: 'lit-drama', subjectId: 'lit', name: 'Drama' },
]

/** Mock template — configurable per exam type (docs/01-aceminds-prd.md §3). Demo values are small. */
export const MOCK_TEMPLATE = {
  id: 'demo-utme-mock',
  examTypeId: 'utme',
  title: 'UTME Demo Mock',
  durationSeconds: 20 * 60, // demo: 20 min. Real UTME: 180 min / 180 questions.
  questionCount: 15,
}

// Seeded sample questions (original wording — no copyrighted past questions).
export const QUESTIONS: Question[] = [
  {
    id: 'q-eng-1', subjectId: 'eng', topicId: 'eng-lec', type: 'mcq', difficulty: 1, year: 2024, source: 'AceMinds original',
    stem: 'Choose the option nearest in meaning to the underlined word: "The chairman\'s remarks were quite *pertinent* to the issue."',
    options: ['Irrelevant', 'Relevant', 'Lengthy', 'Confusing'], correctIndex: 1,
    explanation: '"Pertinent" means relevant or appropriate to the matter at hand.',
  },
  {
    id: 'q-eng-2', subjectId: 'eng', topicId: 'eng-lec', type: 'mcq', difficulty: 2, year: 2024, source: 'AceMinds original',
    stem: 'Complete the sentence: "Neither the teacher nor the students ___ aware of the new rule."',
    options: ['was', 'were', 'is', 'has been'], correctIndex: 1,
    explanation: 'With neither…nor, the verb agrees with the nearer subject: "students" (plural) → "were".',
  },
  {
    id: 'q-eng-3', subjectId: 'eng', topicId: 'eng-comp', type: 'mcq', difficulty: 2, year: 2024, source: 'AceMinds original',
    stem: 'In a passage, a writer states: "The policy, though well-intentioned, only tinkered at the edges." The writer implies that the policy was —',
    options: ['fully effective', 'only superficially reformed', 'widely popular', 'immediately repealed'], correctIndex: 1,
    explanation: '"Tinkered at the edges" idiomatically means making only minor, superficial changes.',
  },
  {
    id: 'q-math-1', subjectId: 'math', topicId: 'math-alc', type: 'mcq', difficulty: 1, year: 2024, source: 'AceMinds original',
    stem: 'Solve for x: 3x − 7 = 14',
    options: ['x = 3', 'x = 7', 'x = 21', 'x = −7'], correctIndex: 1,
    explanation: '3x = 14 + 7 = 21, so x = 7.',
  },
  {
    id: 'q-math-2', subjectId: 'math', topicId: 'math-geo', type: 'mcq', difficulty: 2, year: 2024, source: 'AceMinds original',
    stem: 'The circumference of a circle is 44 cm. Using π = 22/7, what is its radius?',
    options: ['6 cm', '7 cm', '14 cm', '22 cm'], correctIndex: 1,
    explanation: 'C = 2πr → 44 = 2 × 22/7 × r → r = 44 × 7 / 44 = 7 cm.',
    pictures: [{ url: '/images/demo/circle-radius.svg', alt: 'A circle with centre O, radius r and circumference 44 cm' }],
  },
  {
    id: 'q-math-3', subjectId: 'math', topicId: 'math-sta', type: 'mcq', difficulty: 2, year: 2024, source: 'AceMinds original',
    stem: 'Find the mean of the data set: 4, 8, 6, 10, 2',
    options: ['5', '6', '7', '8'], correctIndex: 1,
    explanation: 'Sum = 30, count = 5 → mean = 30/5 = 6.',
  },
  {
    id: 'q-phy-1', subjectId: 'phy', topicId: 'phy-mec', type: 'mcq', difficulty: 2, year: 2024, source: 'AceMinds original',
    stem: 'A body of mass 5 kg accelerates at 2 m/s². The resultant force on it is:',
    options: ['2.5 N', '7 N', '10 N', '25 N'], correctIndex: 2,
    explanation: 'F = ma = 5 × 2 = 10 N.',
  },
  {
    id: 'q-phy-2', subjectId: 'phy', topicId: 'phy-ele', type: 'mcq', difficulty: 2, year: 2024, source: 'AceMinds original',
    stem: 'Two 6 Ω resistors connected in parallel have an effective resistance of:',
    options: ['12 Ω', '6 Ω', '3 Ω', '0.5 Ω'], correctIndex: 2,
    explanation: '1/R = 1/6 + 1/6 = 2/6 → R = 3 Ω.',
  },
  {
    id: 'q-che-1', subjectId: 'che', topicId: 'che-oro', type: 'mcq', difficulty: 2, year: 2024, source: 'AceMinds original',
    stem: 'Which of the following is a saturated hydrocarbon?',
    options: ['Ethene', 'Ethane', 'Benzene', 'Ethyne'], correctIndex: 1,
    explanation: 'Ethane (C₂H₆) has only single bonds — saturated. The others contain double/triple bonds or aromatic rings.',
  },
  {
    id: 'q-che-2', subjectId: 'che', topicId: 'che-phy', type: 'mcq', difficulty: 3, year: 2024, source: 'AceMinds original',
    stem: 'The pH of a 0.001 mol/L HCl solution is:',
    options: ['1', '2', '3', '11'], correctIndex: 2,
    explanation: 'HCl is a strong acid: [H⁺] = 10⁻³ → pH = −log(10⁻³) = 3.',
  },
  {
    id: 'q-bio-1', subjectId: 'bio', topicId: 'bio-cell', type: 'mcq', difficulty: 1, year: 2024, source: 'AceMinds original',
    stem: 'Which organelle is the main site of aerobic respiration?',
    options: ['Ribosome', 'Mitochondrion', 'Golgi body', 'Lysosome'], correctIndex: 1,
    explanation: 'The mitochondrion produces most ATP via the Krebs cycle and oxidative phosphorylation.',
  },
  {
    id: 'q-bio-2', subjectId: 'bio', topicId: 'bio-eco', type: 'mcq', difficulty: 2, year: 2024, source: 'AceMinds original',
    stem: 'In a food chain grass → grasshopper → lizard → hawk, the lizard is a:',
    options: ['Producer', 'Primary consumer', 'Secondary consumer', 'Decomposer'], correctIndex: 2,
    explanation: 'The lizard eats the primary consumer (grasshopper), making it a secondary consumer.',
  },
  {
    id: 'q-eco-1', subjectId: 'eco', topicId: 'eco-mic', type: 'mcq', difficulty: 2, year: 2024, source: 'AceMinds original',
    stem: 'When the price of a good rises and total revenue falls, demand for the good is:',
    options: ['Elastic', 'Inelastic', 'Unit elastic', 'Perfectly inelastic'], correctIndex: 0,
    explanation: 'If price ↑ leads to total revenue ↓, quantity demanded fell proportionally more — demand is elastic.',
  },
  {
    id: 'q-eco-2', subjectId: 'eco', topicId: 'eco-mac', type: 'mcq', difficulty: 2, year: 2024, source: 'AceMinds original',
    stem: 'Which of these is most likely to reduce inflation in an economy?',
    options: ['Increasing money supply', 'Reducing interest rates', 'Raising interest rates', 'Increasing government spending'], correctIndex: 2,
    explanation: 'Higher interest rates cool demand and spending, easing inflationary pressure.',
  },
  {
    id: 'q-gov-1', subjectId: 'gov', topicId: 'gov-inst', type: 'mcq', difficulty: 2, year: 2024, source: 'AceMinds original',
    stem: 'The supreme law of the Federal Republic of Nigeria is the:',
    options: ['National Anthem', 'Constitution', 'Electoral Act', 'Revenue Allocation Decree'], correctIndex: 1,
    explanation: 'Section 1 of the 1999 Constitution declares it the supreme law of Nigeria.',
  },
  {
    id: 'q-lit-1', subjectId: 'lit', topicId: 'lit-drama', type: 'mcq', difficulty: 2, year: 2024, source: 'AceMinds original',
    stem: 'A speech in a play where a character speaks their inner thoughts aloud to the audience, hidden from other characters, is called:',
    options: ['Aside', 'Soliloquy', 'Prologue', 'Chorus'], correctIndex: 1,
    explanation: 'A soliloquy reveals a character\'s private thoughts; an aside is brief and may be heard by some characters.',
  },
]
