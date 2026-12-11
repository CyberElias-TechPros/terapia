// Exam-board-independent content (docs/01-aceminds-prd.md §3–4)
// Board → Exam Type → Subject → Topic → Question. No hardcoded engines.

export interface ExamBoard {
  id: string
  name: string
  code: string
}

export interface ExamType {
  id: string
  boardId: string
  name: string
  code: string
  available: boolean // MVP = JAMB UTME only; others phase 2
}

export interface Subject {
  id: string
  name: string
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
}

export const EXAM_BOARDS: ExamBoard[] = [
  { id: 'jamb', name: 'Joint Admissions & Matriculation Board', code: 'JAMB' },
  { id: 'waec', name: 'West African Examinations Council', code: 'WAEC' },
  { id: 'neco', name: 'National Examinations Council', code: 'NECO' },
]

export const EXAM_TYPES: ExamType[] = [
  { id: 'utme', boardId: 'jamb', name: 'UTME', code: 'UTME', available: true },
  { id: 'ssce', boardId: 'waec', name: 'SSCE', code: 'SSCE', available: false },
  { id: 'neco-ssce', boardId: 'neco', name: 'SSCE', code: 'SSCE', available: false },
]

export const SUBJECTS: Subject[] = [
  { id: 'eng', name: 'Use of English', code: 'ENG' },
  { id: 'math', name: 'Mathematics', code: 'MTH' },
  { id: 'phy', name: 'Physics', code: 'PHY' },
  { id: 'che', name: 'Chemistry', code: 'CHM' },
  { id: 'bio', name: 'Biology', code: 'BIO' },
  { id: 'eco', name: 'Economics', code: 'ECO' },
  { id: 'gov', name: 'Government', code: 'GOV' },
  { id: 'lit', name: 'Literature-in-English', code: 'LIT' },
]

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
