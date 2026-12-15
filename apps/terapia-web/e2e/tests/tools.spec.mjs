import fs from 'node:fs'
import { test, expect } from '@playwright/test'
import { enter, expectNoSidewaysScroll, stored, watchErrors, watchRequests } from './helpers.mjs'

const at = (daysAgo = 0) => new Date(Date.now() - daysAgo * 86_400_000).toISOString()

test('Tools lists every tool, and the bar marks Tools on each of their screens', async ({ page }) => {
  await enter(page)
  await page.goto('/tools')
  await expect(page.getByRole('heading', { level: 1, name: 'Tools' })).toBeVisible()
  const links = await page.locator('#main, main').first().getByRole('link').evaluateAll((els) => els.map((a) => a.getAttribute('href')))
  for (const href of ['/thought-records', '/steps', '/problems', '/exercises/grounding', '/exercises/breathing', '/plan']) expect(links).toContain(href)
  for (const path of ['/tools', '/steps', '/problems', '/plan', '/thought-records']) {
    await page.goto(path)
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Tools' })).toHaveAttribute('aria-current', 'page')
  }
})

test('the three practical lessons lead to their own tools', async ({ page }) => {
  await enter(page, { lessonProgress: ['small-steps', 'problem-solving', 'keeping-going'].map((slug) => ({ slug, completedAt: at() })) })
  for (const [slug, label, href] of [
    ['small-steps', 'Plan a small step', '/steps'],
    ['problem-solving', 'Work through a problem', '/problems/write'],
    ['keeping-going', 'Write your plan', '/plan'],
  ]) {
    await page.goto(`/learn/${slug}`)
    await expect(page.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', href)
  }
})

test('a small step: planned, shown on Today, looked back on without a score, planned again smaller, deleted', async ({ page, baseURL }) => {
  const errors = watchErrors(page)
  const requests = watchRequests(page, baseURL)
  await enter(page)
  await page.goto('/steps')
  await expect(page.getByRole('heading', { level: 1, name: 'Small steps' })).toBeVisible()

  // Nothing is saved without saying what the step is.
  await page.getByRole('button', { name: 'Save this step' }).click()
  await expect(page.locator('#main, main').first().getByRole('alert')).toBeVisible()
  expect((await stored(page)).steps).toHaveLength(0)

  await page.getByLabel('What I will do').fill('STEP-WALK to the junction and back')
  await page.getByLabel('When and where (optional)').fill('after I eat this evening')
  await page.getByRole('button', { name: 'Save this step' }).click()
  const planned = page.getByRole('list', { name: 'Steps you have planned' })
  await expect(planned.getByRole('listitem')).toHaveCount(1)
  await expect(planned).toContainText('STEP-WALK to the junction and back')
  await expect(page.getByText(/overdue|late|missed/i)).toHaveCount(0)
  await expectNoSidewaysScroll(page)

  await page.goto('/today')
  await expect(page.getByText('A step you planned')).toBeVisible()
  await expect(page.getByText('STEP-WALK to the junction and back')).toBeVisible()
  await page.getByRole('link', { name: 'Open small steps' }).click()
  await expect(page).toHaveURL(/\/steps$/)

  await page.getByRole('button', { name: /^Look back on/ }).click()
  await page.getByRole('button', { name: 'Save how it went' }).click()
  await expect(page.getByText('Choose one of the three.')).toBeVisible()
  await page.getByRole('group', { name: 'How did it go?' }).getByRole('button', { name: 'I did part of it' }).click()
  await page.getByRole('group', { name: 'Compared with before, I felt' }).getByRole('button', { name: 'A little better' }).click()
  await page.getByLabel('What I noticed (optional)').fill('STEP-NOTICED the air helped')
  await page.getByRole('button', { name: 'Save how it went' }).click()

  const looked = page.getByRole('list', { name: 'Steps you have looked back on' })
  await expect(looked.getByRole('listitem')).toHaveCount(1)
  await expect(looked).toContainText('STEP-NOTICED the air helped')
  let state = await stored(page)
  expect(state.steps[0]).toMatchObject({ status: 'partly', after: 'little_better', noticed: 'STEP-NOTICED the air helped', when: 'after I eat this evening' })
  // The person's own word is kept, never a number.
  expect(Object.values(state.steps[0]).some((v) => typeof v === 'number')).toBe(false)

  await page.reload()
  await expect(page.getByRole('list', { name: 'Steps you have looked back on' }).getByRole('listitem')).toHaveCount(1)

  // "Plan it again" puts the same step back on the planned list.
  await page.getByRole('button', { name: /^Plan it again/ }).click()
  await expect(page.getByRole('list', { name: 'Steps you have planned' }).getByRole('listitem')).toHaveCount(1)
  expect((await stored(page)).steps).toHaveLength(1)
  await page.getByRole('button', { name: /^Look back on/ }).click()
  await page.getByRole('group', { name: 'How did it go?' }).getByRole('button', { name: 'Not this time' }).click()
  await expect(page.getByText('That is information, not failure.')).toBeVisible()
  await page.getByRole('button', { name: 'Save how it went' }).click()
  // "Not this time" offers a smaller version, started from the same words.
  await page.getByRole('button', { name: 'Plan a smaller version' }).click()
  await expect(page.getByLabel('What I will do')).toHaveValue(/STEP-WALK/)
  await page.getByLabel('What I will do').fill('STEP-SMALLER to the gate and back')
  await page.getByRole('button', { name: 'Save this step' }).click()
  await expect(page.getByRole('list', { name: 'Steps you have planned' }).getByRole('listitem')).toHaveCount(1)
  expect((await stored(page)).steps).toHaveLength(2)

  await page.getByRole('button', { name: 'Delete the step: STEP-SMALLER to the gate and back' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^Delete/ }).click()
  await expect(page.getByText('STEP-SMALLER to the gate and back')).toHaveCount(0)
  state = await stored(page)
  expect(state.steps).toHaveLength(1)

  expect(requests.offSite()).toEqual([])
  expect(requests.carrying('STEP-WALK')).toEqual([])
  expect(requests.carrying('STEP-NOTICED')).toEqual([])
  expect(errors).toEqual([])
})

test('problem solving: saved as it is written, resumed, finished into a small step, and what happened is added later', async ({ page, baseURL }) => {
  const errors = watchErrors(page)
  const requests = watchRequests(page, baseURL)
  await enter(page)
  await page.goto('/problems')
  await expect(page.getByRole('heading', { level: 1, name: 'Problem solving' })).toBeVisible()
  await page.getByRole('link', { name: 'Work through a problem' }).click()
  await expect(page).toHaveURL(/\/problems\/write/)

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What is the problem?')
  await page.getByLabel('The problem, in one sentence').fill('PROBLEM-RENT is due and I am short')
  await expect.poll(async () => (await stored(page)).problems[0]?.problem).toBe('PROBLEM-RENT is due and I am short')
  await page.getByRole('button', { name: 'Next: what you could do' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What could you do?')
  await page.getByLabel('Option 1', { exact: true }).fill('OPTION-LANDLORD ask for two weeks')
  await page.getByRole('button', { name: 'Add another option' }).click()
  await page.getByLabel('Option 2', { exact: true }).fill('OPTION-BROTHER ask to borrow')
  await expect.poll(async () => (await stored(page)).problems[0]?.options.filter((o) => o.text).length).toBe(2)

  // Leaving and coming back loses nothing.
  await page.reload()
  await expect(page.getByLabel('Option 2', { exact: true })).toHaveValue('OPTION-BROTHER ask to borrow')
  await page.goto('/today')
  await page.getByRole('link', { name: 'Continue problem solving' }).click()
  await expect(page.getByLabel('Option 1', { exact: true })).toHaveValue('OPTION-LANDLORD ask for two weeks')
  await page.getByRole('button', { name: 'Next: weigh them up' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What is good and what is hard about each?')
  await page.getByLabel('What is good about it').first().fill('GOOD-HONEST it is honest')
  await page.getByLabel('What is hard about it').first().fill('HARD-ASK it is hard to ask')
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Next: choose one' }).click()

  await page.getByRole('radiogroup', { name: 'The option I will try' }).getByRole('radio').first().check()
  await page.getByRole('button', { name: 'Next: the first step' }).click()
  await page.getByLabel('My first step').fill('FIRSTSTEP-MESSAGE write the message tonight')
  await page.getByLabel('When I will take it (optional)').fill('before I sleep')
  await page.getByRole('button', { name: 'See the summary' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your problem, step by step')
  const main = page.locator('#main, main').first()
  for (const piece of ['PROBLEM-RENT', 'OPTION-LANDLORD', 'OPTION-BROTHER', 'GOOD-HONEST', 'FIRSTSTEP-MESSAGE']) await expect(main).toContainText(piece)
  await page.getByRole('button', { name: 'Finish and save' }).click()

  await expect.poll(async () => (await stored(page)).problems[0]?.status).toBe('complete')
  let state = await stored(page)
  expect(state.steps).toHaveLength(1)
  expect(state.steps[0]).toMatchObject({ what: 'FIRSTSTEP-MESSAGE write the message tonight', when: 'before I sleep', status: 'planned', problemId: state.problems[0].id })
  expect(state.problems[0].stepId).toBe(state.steps[0].id)

  // Later, the person opens the record again and writes what happened.
  await expect(page).toHaveURL(/\/problems$/)
  await page.getByRole('list', { name: 'Your problem records' }).getByRole('link', { name: 'Open' }).or(page.getByRole('list', { name: 'Your problem records' }).getByRole('button', { name: 'Open' })).click()
  await expect(page.getByRole('heading', { name: 'Afterwards: what happened?' })).toBeVisible()
  await page.getByLabel('What happened').fill('OUTCOME-AGREED he agreed to ten days')
  await expect.poll(async () => (await stored(page)).problems[0]?.outcome).toBe('OUTCOME-AGREED he agreed to ten days')

  await page.goto('/steps')
  await expect(page.getByRole('list', { name: 'Steps you have planned' })).toContainText('FIRSTSTEP-MESSAGE')

  await page.goto('/problems')
  const list = page.getByRole('list', { name: 'Your problem records' })
  await expect(list.getByRole('listitem')).toHaveCount(1)
  await expect(list).toContainText('PROBLEM-RENT')
  await list.getByRole('button', { name: /^Delete this finished/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^Delete/ }).click()
  await expect(list).toHaveCount(0)
  state = await stored(page)
  expect(state.problems).toHaveLength(0)
  // The step the person planned is theirs to keep.
  expect(state.steps).toHaveLength(1)

  expect(requests.offSite()).toEqual([])
  for (const piece of ['PROBLEM-RENT', 'OPTION-LANDLORD', 'OUTCOME-AGREED']) expect(requests.carrying(piece)).toEqual([])
  expect(errors).toEqual([])
})

test('a problem record with nothing in it is not kept', async ({ page }) => {
  await enter(page)
  await page.goto('/problems/write')
  await page.getByRole('button', { name: 'Next: what you could do' }).click()
  await page.getByRole('link', { name: 'Save and exit' }).or(page.getByRole('button', { name: 'Save and exit' })).click()
  await expect(page).toHaveURL(/\/problems$/)
  expect((await stored(page)).problems).toHaveLength(0)
})

test('my plan for harder days: saved as written, kept after a reload, contacts can be called, and it never leaves the device', async ({ page, baseURL }) => {
  const errors = watchErrors(page)
  const requests = watchRequests(page, baseURL)
  await enter(page)
  await page.goto('/plan')
  await expect(page.getByRole('heading', { level: 1, name: 'My plan for harder days' })).toBeVisible()
  await page.getByLabel('My early signs').fill('PLAN-SIGNS sleeping badly')
  await page.getByLabel('What has helped before').fill('PLAN-HELPS walking, calling Ada')
  await page.getByRole('button', { name: 'Add a person' }).click()
  await page.getByLabel('Name of person 1').fill('PLAN-ADA')
  await page.getByLabel('Phone number of person 1').fill('0803 000 0000')
  await expect.poll(async () => (await stored(page)).plan.contacts[0]?.phone).toBe('0803 000 0000')

  const state = await stored(page)
  expect(state.plan).toMatchObject({ earlySigns: 'PLAN-SIGNS sleeping badly', helps: 'PLAN-HELPS walking, calling Ada' })
  expect(state.plan.contacts[0]).toMatchObject({ name: 'PLAN-ADA' })
  await expect(page.getByRole('link', { name: 'Call PLAN-ADA' })).toHaveAttribute('href', 'tel:08030000000')
  await expectNoSidewaysScroll(page)

  await page.reload()
  await expect(page.getByLabel('My early signs')).toHaveValue('PLAN-SIGNS sleeping badly')
  await expect(page.getByLabel('Name of person 1')).toHaveValue('PLAN-ADA')
  await expect(page.locator('#main, main').first().getByRole('link', { name: 'crisis support' })).toHaveAttribute('href', '/crisis')
  await expect(page.getByRole('button', { name: 'Print my plan' })).toBeVisible()

  await page.getByRole('button', { name: 'Remove person 1' }).click()
  await expect.poll(async () => (await stored(page)).plan.contacts.length).toBe(0)

  await page.goto('/tools')
  await expect(page.getByText('You have written a plan')).toBeVisible()

  expect(requests.offSite()).toEqual([])
  for (const piece of ['PLAN-SIGNS', 'PLAN-ADA', '0803']) expect(requests.carrying(piece)).toEqual([])
  expect(errors).toEqual([])
})

test('a lesson can be kept to come back to, and is listed at the top of Learn', async ({ page }) => {
  await enter(page)
  await page.goto('/learn/thinking-patterns')
  const keep = page.getByRole('button', { name: 'Keep to come back to' })
  await expect(keep).toHaveAttribute('aria-pressed', 'false')
  await keep.click()
  await expect(page.getByRole('button', { name: 'Kept to come back to' })).toHaveAttribute('aria-pressed', 'true')
  expect((await stored(page)).savedLessons).toEqual(['thinking-patterns'])

  await page.goto('/learn')
  const kept = page.getByRole('navigation', { name: 'Kept to come back to' })
  await expect(kept.getByRole('link')).toHaveCount(1)
  await expect(kept.getByRole('link')).toHaveAttribute('href', '/learn/thinking-patterns')
  await kept.getByRole('link').click()
  await page.getByRole('button', { name: 'Kept to come back to' }).click()
  expect((await stored(page)).savedLessons).toEqual([])
  await page.goto('/learn')
  await expect(page.getByRole('navigation', { name: 'Kept to come back to' })).toHaveCount(0)
})

test('mood: the feelings named lately are counted in the person’s own words, with no score', async ({ page }) => {
  await enter(page, {
    moods: [
      { id: 'm1', emotion: 'Tired', intensity: 6, note: '', occurredAt: at(1) },
      { id: 'm2', emotion: 'tired', intensity: 4, note: '', occurredAt: at(2) },
      { id: 'm3', emotion: 'Hopeful', intensity: 5, note: '', occurredAt: at(3) },
      { id: 'm4', emotion: 'Anxious', intensity: 8, note: '', occurredAt: at(60) },
    ],
  })
  await page.goto('/mood')
  const box = page.getByRole('region', { name: 'Feelings you named in the last 30 days' })
  await expect(box).toContainText('From 3 check-ins')
  await expect(box.getByRole('listitem')).toHaveText([/Tired\s+2 times/, /Hopeful\s+once/])
  await expect(box).not.toContainText(/average|score|%/i)
  await expectNoSidewaysScroll(page)
})

test('mood: with fewer than three recent check-ins nothing is summed up', async ({ page }) => {
  await enter(page, { moods: [{ id: 'm1', emotion: 'Tired', intensity: 6, note: '', occurredAt: at(1) }] })
  await page.goto('/mood')
  await expect(page.getByRole('region', { name: 'Feelings you named in the last 30 days' })).toHaveCount(0)
})

const NOTES = () => ({
  thoughtRecords: [
    {
      id: 'tr-1', status: 'complete', step: 7, situation: 'COPY-SITUATION', thoughts: 'COPY-THOUGHT', patterns: ['Mind reading'], emotions: ['Sad'],
      emotionIntensity: 6, evidenceFor: '', evidenceAgainst: '', balancedThought: 'COPY-BALANCED', reRating: 5, occurredAt: at(), createdAt: at(), updatedAt: at(),
    },
  ],
  moods: [{ id: 'm-1', emotion: 'Tired', intensity: 4, note: 'COPY-MOOD', occurredAt: at() }],
  journal: [{ id: 'j-1', title: 'COPY-TITLE', body: 'COPY-BODY', tags: ['work'], occurredAt: at(), createdAt: at(), updatedAt: at() }],
  steps: [{ id: 's-1', what: 'COPY-STEP', when: 'tonight', kind: '', status: 'done', after: 'better', noticed: 'COPY-NOTICED', problemId: null, lookedBackAt: at(), createdAt: at(), updatedAt: at() }],
  problems: [
    {
      id: 'p-1', status: 'complete', step: 5, problem: 'COPY-PROBLEM', options: [{ id: 'o-1', text: 'COPY-OPTION', good: 'COPY-GOOD', hard: '' }], chosenOptionId: 'o-1',
      firstStep: 'COPY-FIRST', firstStepWhen: '', stepId: null, outcome: 'COPY-OUTCOME', createdAt: at(), updatedAt: at(),
    },
  ],
  plan: { earlySigns: 'COPY-SIGNS', helps: '', worsens: '', contacts: [{ id: 'c-1', name: 'COPY-ADA', phone: '0803 000 0000' }], moreHelp: '', updatedAt: at() },
})

test('settings: a copy to read holds every kind of note as plain text', async ({ page }) => {
  await enter(page, NOTES())
  await page.goto('/settings')
  await expect(page.getByText('1 thought record, 1 mood check-in, 1 journal entry, 1 small step, 1 problem record, a plan for harder days')).toBeVisible()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download a copy to read' }).click()])
  expect(download.suggestedFilename()).toMatch(/^terapia-my-notes-\d{4}-\d{2}-\d{2}\.txt$/)
  const text = fs.readFileSync(await download.path(), 'utf8')
  for (const piece of ['COPY-SITUATION', 'COPY-BALANCED', 'Mind reading', 'COPY-MOOD', 'COPY-TITLE', 'COPY-BODY', 'COPY-STEP', 'COPY-NOTICED', 'COPY-PROBLEM', 'COPY-OPTION (the one I chose)'.replace('COPY-OPTION (the one I chose)', '(the one I chose): COPY-OPTION'), 'COPY-OUTCOME', 'COPY-SIGNS', 'COPY-ADA, 0803 000 0000']) {
    expect(text, `the copy should contain ${piece}`).toContain(piece)
  }
  expect(text).not.toContain('{')
})

test('settings: a downloaded file can be restored on a device with other notes, and nothing there is lost', async ({ page, baseURL }) => {
  const requests = watchRequests(page, baseURL)
  // "This device" has one journal entry of its own, and an older copy of the entry in the file.
  await enter(page, {
    journal: [
      { id: 'j-here', title: 'HERE-TITLE', body: 'HERE-BODY', tags: [], occurredAt: at(2), createdAt: at(2), updatedAt: at(2) },
      { id: 'j-1', title: 'OLD-TITLE', body: 'OLD-BODY', tags: [], occurredAt: at(9), createdAt: at(9), updatedAt: at(9) },
    ],
  })
  await page.goto('/settings')
  const file = { app: 'Terapia', format: 1, exportedAt: at(), note: '', data: { version: 1, profile: null, preferences: {}, consents: [], lessonProgress: [{ slug: 'what-cbt-is', completedAt: at() }], exerciseProgress: [], ...NOTES() } }
  const input = page.getByTestId('restore-file')

  // Something that is not a Terapia file is refused and changes nothing.
  await input.setInputFiles({ name: 'holiday.json', mimeType: 'application/json', buffer: Buffer.from('{"photos":[1,2,3]}') })
  await expect(page.getByText('That is not a Terapia file.')).toBeVisible()
  await input.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not json at all') })
  await expect(page.getByText('That is not a Terapia file.')).toBeVisible()
  expect((await stored(page)).journal).toHaveLength(2)

  await input.setInputFiles({ name: 'terapia-my-data.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  const dialog = page.getByRole('dialog', { name: 'Add these notes to this device?' })
  await expect(dialog).toContainText('1 thought record, 1 mood check-in, 1 journal entry, 1 small step, 1 problem record, a plan for harder days')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  expect((await stored(page)).thoughtRecords).toHaveLength(0)

  await input.setInputFiles({ name: 'terapia-my-data.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  await page.getByRole('dialog').getByRole('button', { name: 'Add them' }).click()
  await expect(page.getByText(/^Added from the file: 1 thought record, 1 mood check-in, 1 journal entry, 1 small step, 1 problem record, your plan for harder days, 1 lesson marked as read\.$/)).toBeVisible()

  const state = await stored(page)
  expect(state.journal.map((e) => e.id).sort()).toEqual(['j-1', 'j-here'])
  // Where a note is in both places, the newer copy is kept.
  expect(state.journal.find((e) => e.id === 'j-1').title).toBe('COPY-TITLE')
  expect(state.journal.find((e) => e.id === 'j-here').body).toBe('HERE-BODY')
  expect(state.thoughtRecords).toHaveLength(1)
  expect(state.steps).toHaveLength(1)
  expect(state.problems).toHaveLength(1)
  expect(state.plan.earlySigns).toBe('COPY-SIGNS')
  // The name and the agreement on this device stay as they were.
  expect(state.profile.displayName).toBe('Amaka')
  expect(state.consents).toHaveLength(3)

  // Restoring the same file again changes nothing.
  await input.setInputFiles({ name: 'terapia-my-data.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  await page.getByRole('dialog').getByRole('button', { name: 'Add them' }).click()
  await expect(page.getByText('Everything in that file was already on this device. Nothing was changed.')).toBeVisible()
  expect((await stored(page)).journal).toHaveLength(2)

  // The file is read by the browser. It is not uploaded.
  expect(requests.seen.filter((r) => r.body).map((r) => r.url)).toEqual([])
  expect(requests.carrying('COPY-BODY')).toEqual([])
})

test('help and terms say the things a person needs before relying on the app', async ({ page }) => {
  await page.goto('/help')
  await expect(page.getByRole('heading', { level: 1, name: 'How to use Terapia' })).toBeVisible()
  for (const h of ['Where your notes are', 'Using Terapia without a connection', 'The passcode lock', 'When you need more than an app']) await expect(page.getByRole('heading', { name: h })).toBeVisible()
  await expect(page.getByText('If you forget the passcode, the notes cannot be opened by anyone.')).toBeVisible()

  await page.goto('/terms')
  await expect(page.getByRole('heading', { level: 1, name: 'The terms for using Terapia' })).toBeVisible()
  await expect(page.getByText('Terapia is not an emergency service and nobody watches it.')).toBeVisible()
  await expect(page.getByText('A clinician has not reviewed them.')).toBeVisible()
  await expect(page.getByText(/reviewed by a (lawyer|solicitor)/i)).toHaveCount(0)

  await page.goto('/')
  const footer = page.locator('footer')
  await expect(footer.getByRole('link', { name: 'Help' })).toHaveAttribute('href', '/help')
  await expect(footer.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
})

test('the no-connection page gives the phone numbers on the page itself', async ({ page }) => {
  await page.goto('/offline')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page is not saved on this device yet')
  const calls = await page.locator('main a[href^="tel:"]').evaluateAll((els) => els.map((a) => a.getAttribute('href')))
  expect(calls).toContain('tel:112')
  expect(calls.length).toBeGreaterThanOrEqual(2)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
})

test('when the browser refuses to save, the app says so on every screen and still works until the page is closed', async ({ page }) => {
  const errors = watchErrors(page)
  // What a locked-down browser or some private windows do: any use of storage is refused.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('The operation is insecure.', 'SecurityError')
      },
    })
  })
  const strip = page.getByText('This browser is not letting Terapia save anything, which often happens in a private window. What you write will be gone when you close the page.')

  await page.goto('/crisis')
  await expect(page.locator('main a[href="tel:112"]')).toBeVisible()

  await page.goto('/steps')
  await expect(page).toHaveURL(/\/welcome\?next=%2Fsteps$/)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText(/This browser is not letting Terapia save anything/)).toBeVisible()
  for (const box of await page.getByRole('checkbox').all()) await box.check()
  await page.getByRole('button', { name: 'Agree and continue' }).click()
  await page.getByRole('button', { name: 'Skip' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Small steps' })).toBeVisible()
  await expect(strip).toBeVisible()
  await page.getByLabel('What I will do').fill('MEMORY-STEP only for now')
  await page.getByRole('button', { name: 'Save this step' }).click()
  await expect(page.getByRole('list', { name: 'Steps you have planned' })).toContainText('MEMORY-STEP only for now')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Today' }).click()
  await expect(page.getByText('MEMORY-STEP only for now')).toBeVisible()
  await expect(strip).toBeVisible()
  expect(errors).toEqual([])
})
