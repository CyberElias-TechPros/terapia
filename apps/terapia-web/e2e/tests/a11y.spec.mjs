import AxeBuilder from '@axe-core/playwright'
import { test, expect } from '@playwright/test'
import { enter } from './helpers.mjs'

// What a machine can find of WCAG 2.2 AA: contrast, names, labels, landmarks, heading order.
// It finds perhaps a third of real problems. A person with a screen reader finds the rest,
// and nobody has done that yet (docs/16-terapia-roadmap.md, item 13).

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const at = () => new Date().toISOString()

const NOTES = {
  moods: [1, 2, 3].map((n) => ({ id: `m${n}`, emotion: n === 3 ? 'Hopeful' : 'Tired', intensity: 4 + n, note: 'A note', occurredAt: at() })),
  thoughtRecords: [
    { id: 'tr-1', status: 'complete', step: 7, situation: 'A meeting', thoughts: 'I will fail', patterns: ['Fortune telling'], emotions: ['Anxious'], emotionIntensity: 7, evidenceFor: 'x', evidenceAgainst: 'y', balancedThought: 'z', reRating: 4, occurredAt: at(), createdAt: at(), updatedAt: at() },
    { id: 'tr-2', status: 'draft', step: 2, situation: 'A call', thoughts: '', patterns: [], emotions: [], emotionIntensity: null, evidenceFor: '', evidenceAgainst: '', balancedThought: '', reRating: null, occurredAt: at(), createdAt: at(), updatedAt: at() },
  ],
  journal: [{ id: 'j-1', title: 'A title', body: 'Some words', tags: ['work'], occurredAt: at(), createdAt: at(), updatedAt: at() }],
  steps: [
    { id: 's-1', what: 'Walk to the junction', when: 'tonight', kind: 'pleasure', status: 'planned', after: '', noticed: '', problemId: null, lookedBackAt: null, createdAt: at(), updatedAt: at() },
    { id: 's-2', what: 'Call Ada', when: '', kind: 'connection', status: 'done', after: 'better', noticed: 'Good', problemId: null, lookedBackAt: at(), createdAt: at(), updatedAt: at() },
    { id: 's-3', what: 'Tidy one shelf', when: '', kind: '', status: 'not_done', after: '', noticed: '', problemId: null, lookedBackAt: at(), createdAt: at(), updatedAt: at() },
  ],
  problems: [
    { id: 'p-1', status: 'draft', step: 2, problem: 'Rent', options: [{ id: 'o-1', text: 'Ask the landlord', good: '', hard: '' }, { id: 'o-2', text: 'Ask my brother', good: '', hard: '' }], chosenOptionId: null, firstStep: '', firstStepWhen: '', stepId: null, outcome: '', createdAt: at(), updatedAt: at() },
    { id: 'p-2', status: 'complete', step: 5, problem: 'Work', options: [{ id: 'o-3', text: 'Talk to my manager', good: 'Honest', hard: 'Hard' }], chosenOptionId: 'o-3', firstStep: 'Write it down', firstStepWhen: '', stepId: null, outcome: '', createdAt: at(), updatedAt: at() },
  ],
  plan: { earlySigns: 'Sleeping badly', helps: 'Walking', worsens: '', contacts: [{ id: 'c-1', name: 'Ada', phone: '0803 000 0000' }], moreHelp: '', updatedAt: at() },
  lessonProgress: [{ slug: 'what-cbt-is', completedAt: at() }],
  savedLessons: ['thinking-patterns'],
}

/** Wait for anything fading or sliding in to finish, so colours are read as a person would see them. */
async function settled(page) {
  await page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    const ending = document.getAnimations().filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime ?? Infinity))
    await Promise.all(ending.map((a) => a.finished.catch(() => {})))
  })
}

async function check(page, label) {
  await settled(page)
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  const found = results.violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n${v.nodes.slice(0, 4).map((n) => `    ${n.target.join(' ')}  ${n.failureSummary?.split('\n').slice(1, 2).join(' ').trim() ?? ''}`).join('\n')}`)
  expect(found, `accessibility problems on ${label}`).toEqual([])
}

const PUBLIC = ['/', '/about', '/privacy', '/terms', '/help', '/crisis', '/offline', '/welcome', '/exercises/grounding', '/exercises/breathing', '/no-such-page']
const PRIVATE = ['/today', '/learn', '/learn/what-cbt-is', '/learn/thinking-patterns', '/tools', '/thought-records', '/thought-records/write', '/thought-records/write?id=tr-1', '/steps', '/problems', '/problems/write?id=p-1', '/problems/write?id=p-2', '/plan', '/journal', '/mood', '/settings']

for (const path of PUBLIC) {
  test(`${path} has no accessibility problem a machine can find`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'networkidle' })
    await check(page, path)
  })
}

for (const path of PRIVATE) {
  test(`${path} with notes in it has no accessibility problem a machine can find`, async ({ page }) => {
    await enter(page, NOTES)
    await page.goto(path, { waitUntil: 'networkidle' })
    await expect(page.locator('h1')).toHaveCount(1)
    await check(page, path)
  })
}

test('the welcome steps, the lock screen and the open forms have no accessibility problem a machine can find', async ({ page }) => {
  await page.goto('/welcome')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Agree and continue' }).click()
  await check(page, 'welcome step 2 with its message')

  await enter(page, NOTES)
  await page.goto('/steps')
  await page.getByRole('button', { name: /^Look back on/ }).click()
  await page.getByRole('group', { name: 'How did it go?' }).getByRole('button', { name: 'I did it' }).click()
  await check(page, 'looking back on a step')

  await page.goto('/settings')
  await page.getByRole('button', { name: 'Set a passcode' }).click()
  await check(page, 'setting a passcode')
  await page.getByLabel('New passcode', { exact: true }).fill('river stone 42')
  await page.getByLabel('New passcode, again').fill('river stone 42')
  await page.getByLabel('I understand that a forgotten passcode cannot be reset.').check()
  await page.getByRole('button', { name: 'Turn on the lock' }).click()
  await expect(page.getByRole('button', { name: 'Lock now' })).toBeVisible()
  await page.getByRole('button', { name: 'Delete everything' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await check(page, 'the delete dialog')
  await page.getByRole('button', { name: 'Keep my data' }).click()

  await page.goto('/today')
  await expect(page.getByRole('heading', { level: 1, name: 'Your notes are locked' })).toBeVisible()
  await page.getByLabel('Passcode').fill('wrong')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByText('That passcode did not open your notes.')).toBeVisible()
  await page.getByRole('button', { name: 'Forgotten your passcode?' }).click()
  await check(page, 'the lock screen')
})
