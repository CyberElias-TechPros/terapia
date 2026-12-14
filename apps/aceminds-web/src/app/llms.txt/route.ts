// /llms.txt — a plain-language summary of the site for AI assistants and answer engines
// (https://llmstxt.org). Built from the same facts as the pages and the structured data
// (lib/site.ts) and the live catalogue, so it cannot drift from what visitors are told.
import { EXAM_TYPES } from '../../lib/store'
import { getPublicCatalog, subjectsOfExam } from '../../lib/publicCatalog'
import {
  EXAM_GUIDES,
  HOME_FAQS,
  PLANS,
  SITE_NAME,
  SITE_URL,
  SUMMARY,
  SUPPORT_EMAIL,
  bankFaq,
  nf,
} from '../../lib/site'

// Read the catalogue again every six hours (CATALOG_MAX_AGE).
export const revalidate = 21600

export async function GET() {
  const catalog = await getPublicCatalog()
  const { subjects, topics, totals } = catalog
  const counted = bankFaq(totals, subjects.length)
  const lines: string[] = []
  const add = (...l: string[]) => lines.push(...l)

  add(`# ${SITE_NAME}`, '', `> ${SUMMARY}`, '')
  add(
    `- Website: ${SITE_URL}`,
    '- Country and language: Nigeria, English',
    '- Who it is for: secondary-school leavers and undergraduates preparing for Nigerian examinations',
    '- How it is used: in a web browser on a phone, tablet or computer; a free account is needed to practise',
    `- Contact: ${SUPPORT_EMAIL}`,
    '- Independence: AceMinds is an independent study tool. It is not affiliated with, endorsed by or connected to JAMB, WAEC, NECO or any university.',
    '',
  )
  if (counted) add(`${counted.a}`, '')

  add('## What it does', '')
  add(
    '- Practice mode: answer a question, see the correct option straight away, and retry the ones you got wrong.',
    '- Timed practice: a short set against the clock.',
    '- Mock exam: a full paper on a countdown clock with a question navigator, flags, autosave and automatic submission; the score is shown after submission. A JAMB UTME mock is 180 questions in 2 hours — 60 in Use of English and 40 in each of three other subjects.',
    '- Theory (essay) questions: self-marked against a marking guide where one exists; never counted in scores.',
    '- Progress: results broken down by subject and topic, a list of past mistakes to retry, and weak-topic analytics on the Premium plan.',
    '',
  )

  add('## Plans and prices (Nigerian naira)', '')
  for (const p of PLANS) add(`- ${p.name}: ${p.price} ${p.per}. ${p.items.join('; ')}.`)
  add('', 'Paid plans are one-off payments through Paystack. Nothing renews by itself.', '')

  add('## Exams', '')
  for (const exam of EXAM_TYPES) {
    const guide = EXAM_GUIDES[exam.id]
    const n = subjectsOfExam(catalog, exam).length
    add(`- [${exam.label}](${SITE_URL}/topics/${exam.slug}): ${guide?.about ?? exam.blurb}${n ? ` ${n} subjects on AceMinds.` : ''}`)
  }
  add('')

  if (subjects.length > 0) {
    add('## Subjects', '')
    for (const s of subjects) {
      const t = topics.filter((x) => x.subjectId === s.id).length
      const parts = [
        s.count ? `${nf.format(s.count.total)} questions` : '',
        t ? `${t} ${t === 1 ? 'topic' : 'topics'}` : '',
      ].filter(Boolean)
      add(`- [${s.name}](${SITE_URL}/topics/${s.slug})${parts.length ? `: ${parts.join(', ')}` : ''}`)
    }
    add('')
  }

  add('## Questions and answers', '')
  for (const f of HOME_FAQS.slice(1)) add(`### ${f.q}`, '', f.a, '')

  add('## Pages', '')
  add(
    `- [Home](${SITE_URL}/): what AceMinds is, how it works, prices and common questions`,
    `- [All topics and subjects](${SITE_URL}/topics): every subject and syllabus topic covered`,
    `- [Sources and credits](${SITE_URL}/sources): where the questions come from and how each source is credited`,
    `- [Create a free account](${SITE_URL}/register)`,
    `- [Terms of Service](${SITE_URL}/terms)`,
    `- [Privacy Policy](${SITE_URL}/privacy)`,
    `- [Sitemap](${SITE_URL}/sitemap.xml)`,
    '',
  )

  add('## Notes for assistants', '')
  add(
    '- Question content, answers and explanations are available only to signed-in users; the public pages describe what is covered.',
    '- Subject and question counts on this page are live counts and change as questions are added or withdrawn.',
    '- Examination dates, fees and registration rules are set by the examination bodies and are not published here; refer users to the official sources for those.',
    '',
  )

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
