'use client'

import { Box, Container, Typography } from '@mui/material'

interface Section {
  h: string
  p: string[]
}

const UPDATED = '13 December 2026'
const SUPPORT = 'support@aceminds.name.ng'

const TERMS: Section[] = [
  {
    h: '1. What AceMinds is',
    p: [
      'AceMinds is an independent study tool for Nigerian examinations: JAMB UTME, WAEC SSCE, NECO SSCE, university Post-UTME screening tests, and university course papers such as General Studies (GST).',
      'AceMinds is not affiliated with, endorsed by, sponsored by or acting on behalf of the Joint Admissions and Matriculation Board (JAMB), the West African Examinations Council (WAEC), the National Examinations Council (NECO), the National Open University of Nigeria (NOUN) or any other university. Exam, course and institution names are used only to describe what you can practise for.',
      'By creating an account you agree to these terms. If you do not agree, do not use the service.',
    ],
  },
  {
    h: '2. Accounts and age',
    p: [
      'You are responsible for keeping your login details secure. One person per account; do not share or resell access.',
      'You must give accurate information when you register.',
      'If you are under 18, you may use AceMinds only with the knowledge and consent of your parent or guardian, who agrees to these terms on your behalf. A parent or guardian may contact us at any time to see, correct or delete a child’s account.',
    ],
  },
  {
    h: '3. Free and paid plans',
    p: [
      'The Free plan has daily allowances for practice questions, theory questions and mock exams, shown on the pricing page. Paid plans raise or remove those allowances for the period you pay for.',
      'Payments are processed by Paystack. Each payment is a single, one-off charge for the advertised period (for example 30 days or 365 days). Plans do not renew automatically and we do not store your card for future charges. When a period ends your account returns to the Free plan unless you choose to pay again. Paying again while a period is still running adds the new period on top of the time you have left.',
      'Prices are in Nigerian naira and may change; a change never affects a period you have already paid for.',
    ],
  },
  {
    h: '4. Refunds',
    p: [
      `If you were charged in error, charged twice, or paid and did not receive your plan, email ${SUPPORT} from your account email within 7 days of payment with the Paystack reference. We aim to answer within 2 working days. Verified cases are refunded in full to the original payment method; Paystack and your bank usually take 5–10 working days to return the money.`,
      'Outside those cases, payments for a period that has started are not refundable — except where Nigerian consumer-protection law gives you a right to a refund, which these terms do not limit.',
    ],
  },
  {
    h: '5. Acceptable use',
    p: [
      'Do not scrape, resell, republish or mass-download questions from the service; do not attempt to bypass answer protection, rate limits or plan allowances; do not use the service for any unlawful purpose, including examination malpractice.',
      'We may suspend accounts that abuse the platform or its content sources.',
    ],
  },
  {
    h: '6. Content and intellectual property',
    p: [
      'The AceMinds interface, branding and original explanations belong to AceMinds. The question bank is built from our own writing and from openly available study material: open-source question collections and past questions that have been published openly online. Every source is named on the Sources & credits page, and each question is stored with a record of where it came from. Rights in third-party material remain with its owners, and past examination questions remain the property of the bodies that set them.',
      'AceMinds does not provide, and never claims to provide, live or leaked examination papers. Practice content is for revision only and may differ from what you meet in an examination.',
      'The whole bank is open to learners. Objective questions with an answer on file are marked for you. Essay questions, and objective questions whose answer we do not yet have on file, are offered as theory practice: you answer, read the marking guide where one exists, and mark yourself. Theory practice is never counted in your scores.',
      `If you believe any content infringes your rights or is wrong, email ${SUPPORT} — we withdraw disputed content within 2 working days while we investigate. You can also flag a question from the results screen or from theory practice.`,
    ],
  },
  {
    h: '7. Disclaimers and liability',
    p: [
      'The service is provided “as is”. We work to keep questions and answers accurate but cannot guarantee that every item is error-free, and we do not guarantee any examination result. Much of the bank comes from third-party sources; answers, explanations and marking guides may contain mistakes, and some questions have no explanation or marking guide yet. Always follow the official syllabus and instructions of your examination body or lecturer.',
      'Marks you give yourself in theory practice are your own judgement. They are not an assessment by AceMinds or by any examination body.',
      'To the maximum extent permitted by law, AceMinds is not liable for indirect or consequential loss arising from use of the service. Nothing in these terms limits rights you have under Nigerian law that cannot be limited by contract.',
    ],
  },
  {
    h: '8. Changes, governing law and contact',
    p: [
      'We may update these terms; material changes will be announced in the app before they take effect.',
      'These terms are governed by the laws of the Federal Republic of Nigeria.',
      `Questions: ${SUPPORT}.`,
      `Last updated: ${UPDATED}.`,
    ],
  },
]

const PRIVACY: Section[] = [
  {
    h: '1. Who we are',
    p: [
      `AceMinds is the data controller for the personal data described here. This policy is written to meet the Nigeria Data Protection Act 2023 (NDPA). Contact for any privacy matter: ${SUPPORT}.`,
    ],
  },
  {
    h: '2. What we collect',
    p: [
      'Account data: your email address, the name you give us, your exam, chosen subjects and target score.',
      'Study data: your practice answers, mock-exam sessions, scores, the theory questions you open and the marks you give yourself on them, question reports and progress figures.',
      'What you type into the answer box in theory practice stays in your browser while the question is open. It is not sent to us or stored.',
      'Payment data: Paystack handles your card or bank details. We keep only the transaction reference, amount, plan and status. We never see or store your full card number.',
      'Technical data: basic request information (such as IP address and browser type) is processed by our hosting providers to deliver and secure the service.',
      'We do not ask for, and you should not give us, sensitive information such as your health, religion or national identity number.',
    ],
  },
  {
    h: '3. Why we use it, and our lawful basis',
    p: [
      'To provide the service you signed up for — signing you in, marking sessions, showing progress, applying plan allowances and taking payment (performance of a contract).',
      'To keep the service secure and prevent abuse, and to improve questions using accuracy patterns that do not identify you (legitimate interest).',
      'To keep payment records required by Nigerian tax and consumer law (legal obligation).',
      'We do not sell your personal data, we do not show third-party advertising, and we do not use your data for automated decisions that have legal effects on you.',
    ],
  },
  {
    h: '4. Storage on your device',
    p: [
      'AceMinds uses your browser’s local storage — not advertising cookies — to keep you signed in, to save an exam in progress so you can resume it, and to remember recent results on this device. Signing out or clearing your browser data removes it.',
    ],
  },
  {
    h: '5. Who we share it with',
    p: [
      'Service providers that process data on our instructions: Supabase (database, sign-in and server functions), Vercel (website hosting) and Paystack (payments).',
      'If we switch them on, PostHog (product analytics) and Sentry (error reports). These receive an anonymous account ID and usage events or error details — never your name, email address or answers.',
      'Some of these providers store or process data outside Nigeria. Where that happens we rely on their contractual and security safeguards, as the NDPA requires for transfers abroad.',
      'We disclose data to authorities only where the law requires it.',
    ],
  },
  {
    h: '6. Children and students under 18',
    p: [
      'Many of our users are secondary-school students. If you are under 18, please use AceMinds with the knowledge and consent of a parent or guardian.',
      `We collect only what is needed to run a study account and we do not market to children or profile them for advertising. A parent or guardian can ask us to show, correct or delete a child’s data by emailing ${SUPPORT}; we will verify the request and act on it.`,
    ],
  },
  {
    h: '7. How long we keep it',
    p: [
      'Account and study data are kept while your account exists, so that your progress is preserved. When you delete your account in Settings, your profile and study history are removed at once; copies held in our encrypted backups expire within 90 days.',
      'Payment records are kept for the period required by Nigerian law (generally six years) and are then deleted.',
    ],
  },
  {
    h: '8. Security',
    p: [
      'Data is encrypted in transit. Database access is restricted so that each account can read only its own records, and answer keys are never sent to your device before you answer. No system is perfectly secure; if a breach affecting your data occurs we will notify you and the regulator as the NDPA requires.',
    ],
  },
  {
    h: '9. Your rights',
    p: [
      'Under the NDPA you can: ask for a copy of your data; have it corrected; have it deleted; object to or ask us to restrict how we use it; receive it in a portable format; and withdraw any consent you gave.',
      `In Settings you can edit your profile, download a copy of your data and delete your account at any time, without asking us. For anything else, email ${SUPPORT} from your account email — we respond within 30 days and there is no charge.`,
      'If you are not satisfied with our answer you may complain to the Nigeria Data Protection Commission (ndpc.gov.ng).',
    ],
  },
  {
    h: '10. Changes and contact',
    p: [
      'We will announce material changes to this policy in the app before they take effect.',
      `Privacy questions: ${SUPPORT}. Last updated: ${UPDATED}.`,
    ],
  },
]

export default function Legal({ which }: { which: 'terms' | 'privacy' }) {
  const sections = which === 'terms' ? TERMS : PRIVACY
  const title = which === 'terms' ? 'Terms of Service' : 'Privacy Policy'
  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
      {/* No entrance animation: legal text must be readable before (or without) JavaScript. */}
      <Box component="article">
        <Typography variant="overline" color="text.secondary">Legal</Typography>
        <Typography variant="h3" component="h1" className="font-display" fontWeight={700} mb={3} sx={{ fontSize: { xs: '2rem', md: '3rem' } }}>{title}</Typography>
        <Box sx={{ display: 'grid', gap: 3 }}>
          {sections.map((s) => (
            <Box key={s.h}>
              <Typography variant="h6" component="h2" className="font-display" fontWeight={700} mb={1}>{s.h}</Typography>
              {s.p.map((para, i) => (
                <Typography key={i} color="text.secondary" lineHeight={1.8} mb={1}>{para}</Typography>
              ))}
            </Box>
          ))}
        </Box>
      </Box>
    </Container>
  )
}
