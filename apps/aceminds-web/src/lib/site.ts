// Facts about AceMinds that the public pages, the structured data (JSON-LD), /llms.txt and
// the landing page all state. One place, so a search engine, an AI assistant and a visitor
// are never told three different things. Everything here must be true of the live product:
// prices and limits mirror the plans in the database, exam facts are the stable published
// rules of each exam (no dates, no fees — those change every year).
//
// No 'use client' and no server-only imports: both kinds of component read this file.
import { EXAM_TYPES, type ExamType } from './store'

export const SITE_URL = 'https://aceminds.name.ng'
export const SITE_NAME = 'AceMinds'
export const SUPPORT_EMAIL = 'support@aceminds.name.ng'
export const OG_IMAGE = { url: `${SITE_URL}/images/og-cover.jpg`, width: 1424, height: 752, alt: 'AceMinds — CBT exam practice for JAMB, WAEC and NECO' }
export const LOGO_URL = `${SITE_URL}/icons/icon-512.png`

export const TAGLINE = 'CBT exam practice for JAMB, WAEC, NECO and Post-UTME'
export const SUMMARY =
  'AceMinds is an online CBT (computer-based test) practice platform for Nigerian students. It holds past questions for JAMB UTME, WAEC SSCE, NECO SSCE, Post-UTME and university course papers, and offers practice with instant feedback, timed practice and full mock exams, with progress tracking by subject and topic.'

// ---------- plans ----------

export interface Plan {
  name: string
  /** As shown: "₦1,500". */
  price: string
  /** Whole naira, for structured data. */
  naira: number
  /** As shown after the price: "/month". */
  period: string
  /** Plain words: "a month". */
  per: string
  items: string[]
  cta: string
  highlight?: boolean
}

export const PLANS: Plan[] = [
  {
    name: 'Free',
    price: '₦0',
    naira: 0,
    period: 'forever',
    per: 'forever',
    items: ['20 practice questions a day', '10 theory questions a day', '1 mock exam a day', 'Instant marking and review'],
    cta: 'Start free',
  },
  {
    name: 'Basic',
    price: '₦1,500',
    naira: 1500,
    period: '/month',
    per: 'a month',
    items: ['Unlimited practice and theory', '10 mock exams a day', 'Progress tracking', 'One-off payment — no auto-renewal'],
    cta: 'Go Basic',
    highlight: true,
  },
  {
    name: 'Premium',
    price: '₦10,000',
    naira: 10000,
    period: '/year',
    per: 'a year',
    items: ['Everything in Basic', 'Unlimited mock exams', 'Weak-topic analytics', 'A full year for one payment'],
    cta: 'Go Premium',
  },
]

const [FREE, BASIC, PREMIUM] = PLANS
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

export const PRICING_SENTENCE = `The Free plan costs nothing and gives ${lower(FREE.items[0])}, ${lower(FREE.items[1])} and ${lower(FREE.items[2])}. Basic is ${BASIC.price} ${BASIC.per} for unlimited practice and theory and 10 mock exams a day. Premium is ${PREMIUM.price} ${PREMIUM.per} and adds unlimited mock exams and weak-topic analytics.`

// ---------- questions and answers ----------

export interface Faq {
  q: string
  a: string
}

const examNames = EXAM_TYPES.map((e) => e.label)

/** Shown under the price cards. Card details are entered on Paystack's page, never on ours. */
export const PAYMENT_NOTE = 'Payments are handled by Paystack. AceMinds never sees or stores your card details.'

export const NOT_AFFILIATED =
  'No. AceMinds is an independent study tool. It is not affiliated with, endorsed by or connected to JAMB, WAEC, NECO or any university, and it does not offer live or leaked examination papers.'

export const HOME_FAQS: Faq[] = [
  {
    q: 'What is AceMinds?',
    a: SUMMARY,
  },
  {
    q: 'Is AceMinds free?',
    a: `Yes, you can start free without a card. ${PRICING_SENTENCE}`,
  },
  {
    q: 'Which exams can I practise for on AceMinds?',
    a: `${examNames.slice(0, -1).join(', ')} and ${examNames[examNames.length - 1]}. Questions are organised by subject and syllabus topic, and the full list of subjects and topics is public on the Topics page.`,
  },
  {
    q: 'Are the questions real past questions?',
    a: 'Most of the question bank is past objective questions from JAMB, WAEC and NECO papers that were published openly online, together with exam-style practice questions and questions written for AceMinds. Every source is named and credited on the Sources page. Practice questions may differ from those in a real examination.',
  },
  {
    q: 'How does the mock exam work?',
    a: 'A mock exam runs on a countdown clock with a question navigator, flag-for-review, autosave and automatic submission when time is up, and your score is shown only after you submit. A JAMB UTME mock is built from your own four subjects in the real proportions: 60 Use of English questions and 40 in each other subject, 180 questions in 2 hours.',
  },
  {
    q: 'Does AceMinds work on a phone?',
    a: 'Yes. AceMinds runs in the browser on phones, tablets and computers, so there is nothing to install. Every answer is saved as you go, so a dropped connection does not lose your work.',
  },
  {
    q: 'How do I pay, and does a plan renew by itself?',
    a: `Payment is by Paystack. Each paid plan is a one-off payment: ${BASIC.name} covers one month and ${PREMIUM.name} covers one year. Nothing renews by itself; when the period ends you return to the Free plan unless you pay again.`,
  },
  {
    q: 'Do questions come with explanations?',
    a: 'In practice mode you see the correct answer as soon as you answer, with a worked explanation where one is available. Theory (essay) questions are self-marked: you write your answer, open the marking guide where one exists and mark yourself. Theory questions are never counted in your scores.',
  },
  {
    q: 'Is AceMinds connected to JAMB, WAEC or NECO?',
    a: NOT_AFFILIATED,
  },
  {
    q: 'What do I do if a question or answer is wrong?',
    a: `Use "Report issue" on the question in your results or in theory practice, or email ${SUPPORT_EMAIL}. Reported questions are reviewed and corrected or withdrawn.`,
  },
]

// ---------- exam guides (the /topics/<exam> pages) ----------

export interface ExamGuide {
  /** Page title (the site name is added after it) and the heading on the page. */
  title: string
  heading: string
  /** What the exam is, in one or two sentences. */
  about: string
  /** Label and value pairs shown as "At a glance". Stable rules only. */
  facts: [string, string][]
  /** How AceMinds covers it. `{subjects}` is replaced by the number of subjects with questions. */
  coverage: string
  faqs: Faq[]
}

export const FREE_ANSWER = `Yes. ${PRICING_SENTENCE}`
const PHONE_ANSWER =
  'Yes. AceMinds runs in the browser on phones, tablets and computers. Answers are saved as you go, so a dropped connection does not lose your work.'
const GRADES = 'A1 (the best) to F9. A1 to C6 are credit passes, D7 and E8 are passes and F9 is a fail.'
const CREDITS =
  'Most university courses ask for at least five credit passes (C6 or better), including English Language and Mathematics. Check the requirements for your own course and school.'
const THEORY_ANSWER =
  'Yes, in the subjects where they are on file. Theory questions are self-marked: you write your answer, open the marking guide where one exists and mark yourself. They are never counted in your scores. Objective questions are marked for you instantly.'

export const EXAM_GUIDES: Record<string, ExamGuide> = {
  utme: {
    title: 'JAMB UTME CBT Practice & Past Questions',
    heading: 'JAMB UTME CBT practice and past questions',
    about:
      'The Unified Tertiary Matriculation Examination (UTME) is the computer-based test set by the Joint Admissions and Matriculation Board (JAMB) for admission into Nigerian universities, polytechnics and colleges of education.',
    facts: [
      ['Format', 'Computer-based test (CBT), multiple-choice questions'],
      ['Subjects', '4 — Use of English plus the 3 subjects for your course'],
      ['Questions', '180 — 60 in Use of English and 40 in each of the other three'],
      ['Time', '2 hours'],
      ['Score', 'Out of 400 — each subject is scored out of 100'],
    ],
    coverage:
      'AceMinds has practice questions in {subjects} UTME subjects, most of them past questions, organised by syllabus topic. A full UTME mock is built from your own four subjects in the real proportions — 60 Use of English questions and 40 in each of the others, 180 questions on a 2-hour clock — with a question navigator, flags, autosave and automatic submission. A subject with fewer questions in the bank gets a shorter paper, and the clock is scaled to match.',
    faqs: [
      {
        q: 'How many questions are in JAMB UTME, and how long is it?',
        a: 'UTME has 180 questions answered in 2 hours: 60 questions in Use of English and 40 questions in each of your other three subjects.',
      },
      {
        q: 'How is JAMB UTME scored?',
        a: 'Each of the four subjects is scored out of 100, so the highest possible UTME score is 400.',
      },
      {
        q: 'Which subjects are compulsory in JAMB UTME?',
        a: 'Use of English is compulsory for every candidate. The other three subjects depend on the course you are applying for; check the JAMB brochure for your course.',
      },
      { q: 'Can I practise JAMB CBT on my phone?', a: PHONE_ANSWER },
      { q: 'Is JAMB CBT practice on AceMinds free?', a: FREE_ANSWER },
      { q: 'Is AceMinds the official JAMB CBT?', a: NOT_AFFILIATED },
    ],
  },
  ssce: {
    title: 'WAEC Past Questions & CBT Practice',
    heading: 'WAEC past questions and CBT practice',
    about:
      'The West African Senior School Certificate Examination (WASSCE), often called WAEC SSCE, is the school-leaving examination set by the West African Examinations Council (WAEC).',
    facts: [
      ['Papers', 'Most subjects have an objective (multiple-choice) paper and a theory (essay) paper; some also have a practical'],
      ['Grades', GRADES],
      ['Core subjects', 'English Language and Mathematics'],
    ],
    coverage:
      'AceMinds has practice questions in {subjects} WAEC subjects, most of them past questions, organised by syllabus topic. Objective questions are marked for you instantly in practice and mock exams. WAEC theory questions are self-marked: you write your answer, open the marking guide where one exists and mark yourself. You practise 5 to 9 subjects, with English Language and Mathematics always included.',
    faqs: [
      { q: 'How is WAEC graded?', a: `WAEC grades each subject from ${GRADES}` },
      { q: 'How many credits do I need in WAEC?', a: CREDITS },
      { q: 'Does AceMinds have WAEC theory questions?', a: THEORY_ANSWER },
      { q: 'Can I practise WAEC past questions on my phone?', a: PHONE_ANSWER },
      { q: 'Is WAEC practice on AceMinds free?', a: FREE_ANSWER },
      { q: 'Is AceMinds connected to WAEC?', a: NOT_AFFILIATED },
    ],
  },
  'neco-ssce': {
    title: 'NECO Past Questions & CBT Practice',
    heading: 'NECO past questions and CBT practice',
    about:
      'The NECO Senior School Certificate Examination (SSCE) is the school-leaving examination set by the National Examinations Council (NECO) of Nigeria.',
    facts: [
      ['Papers', 'Most subjects have an objective (multiple-choice) paper and a theory (essay) paper; some also have a practical'],
      ['Grades', GRADES],
      ['Core subjects', 'English Language and Mathematics'],
    ],
    coverage:
      'AceMinds has practice questions in {subjects} NECO subjects, organised by syllabus topic. Objective questions are marked for you instantly in practice and mock exams, and theory questions are self-marked with a marking guide where one exists. You practise 5 to 9 subjects, with English Language and Mathematics always included.',
    faqs: [
      { q: 'How is NECO graded?', a: `NECO grades each subject from ${GRADES}` },
      { q: 'How many credits do I need in NECO?', a: CREDITS },
      { q: 'Can I practise NECO past questions on my phone?', a: PHONE_ANSWER },
      { q: 'Is NECO practice on AceMinds free?', a: FREE_ANSWER },
      { q: 'Is AceMinds connected to NECO?', a: NOT_AFFILIATED },
    ],
  },
  postutme: {
    title: 'Post-UTME Past Questions & CBT Practice',
    heading: 'Post-UTME past questions and CBT practice',
    about:
      'Post-UTME is the screening that many Nigerian universities run for candidates who chose them in JAMB UTME. Each school sets its own format, subjects, number of questions and time.',
    facts: [
      ['Set by', 'Each university, for its own applicants'],
      ['Format', 'Differs from school to school — check the instructions your school publishes'],
      ['Usually tested', 'A general paper and the subjects you sat in UTME'],
    ],
    coverage:
      'AceMinds has a Post-UTME general paper built from past screening questions, and you can add your UTME subjects for extra practice — up to 5 subjects in total, {subjects} to choose from. Because every school is different, use it to build speed and accuracy, and check your school’s own instructions for the exact format.',
    faqs: [
      {
        q: 'What is Post-UTME?',
        a: 'Post-UTME is the screening that many Nigerian universities run for candidates who chose them in JAMB UTME. Each university sets its own format, subjects, number of questions and time.',
      },
      {
        q: 'Is Post-UTME the same in every university?',
        a: 'No. Each university decides how it screens its applicants. Some set a computer-based test and some screen with results only, so always check the instructions your school publishes.',
      },
      { q: 'Can I practise Post-UTME questions on my phone?', a: PHONE_ANSWER },
      { q: 'Is Post-UTME practice on AceMinds free?', a: FREE_ANSWER },
      { q: 'Is AceMinds connected to any university?', a: NOT_AFFILIATED },
    ],
  },
  university: {
    title: 'GST & NOUN Past Questions — University Course Practice',
    heading: 'University course practice: GST and NOUN past questions',
    about:
      'University course practice covers General Studies (GST) courses and past course papers of the National Open University of Nigeria (NOUN) in general studies, business, banking and biology.',
    facts: [
      ['Covers', 'General Studies (GST) and NOUN course papers'],
      ['Question types', 'Objective questions and many theory (essay) questions'],
      ['Marking', 'Objective questions are marked for you; theory questions are self-marked'],
    ],
    coverage:
      'AceMinds has {subjects} groups of university papers, organised by course code. Many of these are theory questions: you write your answer, open the marking guide where one exists and mark yourself.',
    faqs: [
      {
        q: 'Which university courses does AceMinds cover?',
        a: 'General Studies (GST) courses and a set of National Open University of Nigeria (NOUN) course papers in general studies, business, banking and biology. The course list is on this page.',
      },
      { q: 'Are the theory questions marked for me?', a: THEORY_ANSWER },
      { q: 'Is university course practice on AceMinds free?', a: FREE_ANSWER },
      { q: 'Is AceMinds connected to NOUN or any university?', a: NOT_AFFILIATED },
    ],
  },
}

export function examGuide(exam: ExamType): ExamGuide | undefined {
  return EXAM_GUIDES[exam.id]
}

/**
 * "How many questions…?" — asked of the home page with the live counts. Returns nothing
 * when the counts are not known, so the page never states a number it cannot stand behind.
 */
export function bankFaq(totals: { objective: number; theory: number; total: number } | undefined, subjects: number): Faq | undefined {
  if (!totals || totals.total === 0 || subjects === 0) return undefined
  return {
    q: 'How many questions does AceMinds have?',
    a: `AceMinds has ${roundedDown(totals.total)} live practice questions across ${subjects} subjects: ${roundedDown(totals.objective)} objective (multiple-choice) questions${totals.theory ? ` and ${roundedDown(totals.theory)} theory questions` : ''}. Faulty questions are withdrawn when they are found, so the number changes.`,
  }
}

// ---------- structured data ----------

export function faqJsonLd(faqs: Faq[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'en-NG',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }
}

/** AceMinds as a web application, with its three plans as offers. No ratings: we have none. */
export function appJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/#app`,
    name: SITE_NAME,
    url: SITE_URL,
    description: SUMMARY,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Any (runs in a web browser)',
    browserRequirements: 'Requires JavaScript',
    inLanguage: 'en-NG',
    isAccessibleForFree: true,
    image: OG_IMAGE.url,
    publisher: { '@id': `${SITE_URL}/#organization` },
    audience: { '@type': 'EducationalAudience', educationalRole: 'student', geographicArea: { '@type': 'Country', name: 'Nigeria' } },
    featureList: [
      'Practice mode with instant feedback',
      'Timed practice',
      'Full mock exams with autosave and automatic submission',
      'Self-marked theory questions with marking guides',
      'Progress tracking by subject and topic',
    ],
    offers: PLANS.map((p) => ({
      '@type': 'Offer',
      name: `${SITE_NAME} ${p.name}`,
      price: p.naira,
      priceCurrency: 'NGN',
      description: `${p.items.join('; ')}.${p.naira ? ` One-off payment for ${p.per.replace(/^a /, 'one ')}; does not renew by itself.` : ''}`,
      url: `${SITE_URL}/#pricing`,
      availability: 'https://schema.org/InStock',
    })),
  }
}

/** Open Graph block for a page. Next replaces the parent's block wholesale, so every page restates the shared parts. */
export function og(page: { title: string; description?: string; path: string }) {
  return {
    type: 'website' as const,
    siteName: SITE_NAME,
    locale: 'en_NG',
    title: page.title,
    ...(page.description ? { description: page.description } : {}),
    url: page.path,
    images: [OG_IMAGE],
  }
}

export const nf = new Intl.NumberFormat('en-NG')

/** "21,400+" — a count rounded down so the page never claims more than the bank holds. */
export function roundedDown(n: number): string {
  const step = n >= 10000 ? 500 : n >= 1000 ? 100 : n >= 100 ? 10 : 1
  const floor = Math.floor(n / step) * step
  return step === 1 ? nf.format(floor) : `${nf.format(floor)}+`
}
