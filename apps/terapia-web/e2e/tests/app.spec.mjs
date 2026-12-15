import fs from 'node:fs'
import { test, expect } from '@playwright/test'
import { enter, expectCrisisOneTapAway, expectNoSidewaysScroll, expectOneH1, freshState, stored, watchErrors, watchRequests } from './helpers.mjs'

const at = () => new Date().toISOString()

async function setSlider(page, name, presses) {
  const slider = page.getByRole('slider', { name })
  await slider.focus()
  for (let i = 0; i < Math.abs(presses); i++) await page.keyboard.press(presses > 0 ? 'ArrowRight' : 'ArrowLeft')
}

test.describe('welcome steps', () => {
  test('a newcomer must agree to all three points, then lands where they were going', async ({ page }) => {
    await page.goto('/today')
    await expect(page).toHaveURL(/\/welcome\?next=%2Ftoday$/)
    await expect(page.getByText('Respond in an emergency.')).toBeVisible()
    await page.getByRole('button', { name: 'Continue' }).click()

    await expect(page.getByRole('heading', { level: 1, name: 'Your privacy and your agreement' })).toBeFocused()
    await page.getByRole('button', { name: 'Agree and continue' }).click()
    await expect(page.locator('#main').getByRole('alert')).toContainText('Please tick all three boxes')
    expect(await stored(page)).toBeNull()

    await page.getByLabel('I am 18 or older.').check()
    await page.getByLabel(/educational self-help/).check()
    await page.getByRole('button', { name: 'Agree and continue' }).click()
    await expect(page.locator('#main').getByRole('alert')).toBeVisible()
    await page.getByLabel(/keeping what I write in this browser/).check()
    await page.getByRole('button', { name: 'Agree and continue' }).click()

    await expect(page.getByRole('heading', { level: 1, name: 'A little about you, if you like' })).toBeVisible()
    await page.getByLabel('Name or nickname (optional)').fill('Tunde')
    await page.getByRole('button', { name: 'Stress', exact: true }).click()
    await page.getByRole('button', { name: 'Go to Today' }).click()

    await expect(page).toHaveURL(/\/today$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Take a quiet moment, Tunde')
    const state = await stored(page)
    expect(state.consents.map((c) => c.type).sort()).toEqual(['age_18_plus', 'device_storage', 'wellness_disclaimer'])
    expect(state.consents.every((c) => /^\d{4}-\d{2}-\d{2}$/.test(c.version) && c.grantedAt)).toBe(true)
    expect(state.profile).toMatchObject({ displayName: 'Tunde', focus: ['Stress'] })
  })

  test('the optional questions can be skipped, and the person returns to the page they asked for', async ({ page }) => {
    await page.goto('/journal')
    await page.getByRole('button', { name: 'Continue' }).click()
    for (const box of await page.getByRole('checkbox').all()) await box.check()
    await page.getByRole('button', { name: 'Agree and continue' }).click()
    await page.getByRole('button', { name: 'Skip' }).click()
    await expect(page).toHaveURL(/\/journal$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Journal' })).toBeVisible()
    expect((await stored(page)).profile.displayName).toBe('')
  })

  test('someone who has already agreed goes straight in', async ({ page }) => {
    await enter(page)
    await page.goto('/welcome')
    await expect(page).toHaveURL(/\/today$/)
  })
})

test.describe('inside the app', () => {
  for (const path of ['/today', '/learn', '/learn/thinking-patterns', '/tools', '/thought-records', '/thought-records/write', '/steps', '/problems', '/problems/write', '/plan', '/journal', '/mood', '/settings']) {
    test(`${path} has one heading, fits the screen, shows the five places and keeps crisis support one tap away`, async ({ page, baseURL }) => {
      const errors = watchErrors(page)
      const requests = watchRequests(page, baseURL)
      await enter(page)
      await page.goto(path, { waitUntil: 'networkidle' })
      await expectOneH1(page)
      await expectNoSidewaysScroll(page)
      await expectCrisisOneTapAway(page)
      const nav = page.getByRole('navigation', { name: 'Main' })
      await expect(nav).toHaveCount(1)
      await expect(nav.getByRole('link')).toHaveText(['Today', 'Learn', 'Tools', 'Journal', 'Mood'])
      expect(requests.offSite(), 'requests to another site').toEqual([])
      expect(errors, 'script errors or browser refusals').toEqual([])
    })
  }

  test('Today greets by name, suggests the first lesson and never shows a streak', async ({ page }) => {
    await enter(page)
    await page.goto('/today')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Take a quiet moment, Amaka')
    await expect(page.getByRole('link', { name: 'Start the first lesson' })).toHaveAttribute('href', '/learn/what-cbt-is')
    await expect(page.getByText(/streak/i)).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Your practice so far' })).toHaveCount(0)
  })
})

test('a lesson: no review claimed, an unmarked check, mark as read, and the next suggestion', async ({ page }) => {
  await enter(page)
  await page.goto('/learn')
  await page.getByRole('link', { name: /What CBT is, and what Terapia is not/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What CBT is, and what Terapia is not')
  await expect(page.getByRole('note').filter({ hasText: 'General education, not advice about your own situation.' })).toBeVisible()
  // No draft label, and no reviewer named, because no review has happened.
  await expect(page.getByText('Draft.')).toHaveCount(0)
  await expect(page.getByText(/Reviewed by/)).toHaveCount(0)

  // The lesson reads a passage beside its skill: exact words, reference and translation.
  const scripture = page.getByRole('region', { name: 'From Scripture' })
  await expect(scripture.locator('blockquote')).toContainText('be ye transformed by the renewing of your mind')
  await expect(scripture).toContainText('Romans 12:2 (KJV)')
  await expect(scripture).toContainText('King James Version. Public domain.')
  await expect(scripture).toContainText('Reflection · Ellis Graham')

  const question = page.getByRole('group', { name: 'Which of these best describes CBT?' })
  await question.getByLabel('A test that tells you what is wrong with you').check()
  await expect(question.getByRole('status')).toContainText('Not quite.')
  await question.getByLabel(/A set of practical skills/).check()
  await expect(question.getByRole('status')).toContainText('Yes.')

  await page.getByRole('button', { name: 'Mark as read' }).click()
  await expect(page.getByText('Marked as read')).toBeVisible()
  expect((await stored(page)).lessonProgress.map((p) => p.slug)).toEqual(['what-cbt-is'])

  await page.goto('/learn')
  await expect(page.getByRole('link', { name: /What CBT is, and what Terapia is not/ })).toContainText('read')
  await page.goto('/today')
  await expect(page.getByRole('link', { name: 'Read this lesson' })).toHaveAttribute('href', '/learn/thoughts-feelings-actions')
  await expect(page.getByText('1 of 9')).toBeVisible()
})

test('every lesson has its passage of Scripture in all five translations', async ({ page }) => {
  test.slow()
  await enter(page)
  await page.goto('/learn')
  const links = page.locator('main a[href^="/learn/"]')
  await expect(links).toHaveCount(9)
  const hrefs = await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))
  expect(new Set(hrefs).size).toBe(9)
  const names = ['KJV, King James Version', 'NKJV, New King James Version', 'NIV, New International Version', 'NLT, New Living Translation', 'MSG, The Message']
  const codes = ['KJV', 'NKJV', 'NIV', 'NLT', 'MSG']
  for (const href of hrefs) {
    await page.goto(href)
    const scripture = page.getByRole('region', { name: 'From Scripture' })
    const picker = scripture.getByRole('group', { name: 'Bible translation' })
    await expect(picker.getByRole('button')).toHaveCount(5)
    const seen = new Set()
    for (let i = 0; i < names.length; i++) {
      await picker.getByRole('button', { name: names[i], exact: true }).click()
      await expect(picker.getByRole('button', { name: names[i], exact: true })).toHaveAttribute('aria-pressed', 'true')
      await expect(picker.locator('[aria-pressed="true"]')).toHaveCount(1)
      await expect(scripture).toContainText(new RegExp(`\\d+:\\d+(-\\d+)? \\(${codes[i]}\\)`))
      const words = (await scripture.locator('blockquote').innerText()).trim()
      expect(words.length).toBeGreaterThan(20)
      seen.add(words)
    }
    // Five translations, five different wordings.
    expect(seen.size).toBe(5)
  }
})

test('choosing a translation changes the passage, shows its notice, and is remembered', async ({ page }) => {
  await enter(page)
  await page.goto('/learn/what-cbt-is')
  const scripture = page.getByRole('region', { name: 'From Scripture' })
  const picker = scripture.getByRole('group', { name: 'Bible translation' })
  const quote = scripture.locator('blockquote')

  await expect(picker.getByRole('button', { name: 'KJV, King James Version', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(quote).toContainText('be ye transformed by the renewing of your mind')

  await picker.getByRole('button', { name: 'NIV, New International Version', exact: true }).click()
  await expect(quote).toHaveText('Do not conform to the pattern of this world, but be transformed by the renewing of your mind. Then you will be able to test and approve what God’s will is—his good, pleasing and perfect will.')
  await expect(scripture).toContainText('Romans 12:2 (NIV)')
  await expect(scripture).toContainText('Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc.')

  await picker.getByRole('button', { name: 'NKJV, New King James Version', exact: true }).click()
  await expect(quote).toContainText('And do not be conformed to this world, but be transformed by the renewing of your mind')
  await expect(scripture).toContainText('Copyright © 1982 by Thomas Nelson')

  await picker.getByRole('button', { name: 'MSG, The Message', exact: true }).click()
  await expect(quote).toContainText('You’ll be changed from the inside out.')
  // The Message groups verses, so the reference says which verses the words come from.
  await expect(scripture).toContainText('From Romans 12:1-2 (MSG)')
  await expect(scripture).toContainText('Used by permission of NavPress')

  await picker.getByRole('button', { name: 'NLT, New Living Translation', exact: true }).click()
  await expect(quote).toContainText('let God transform you into a new person by changing the way you think')
  await expect(scripture).toContainText('Romans 12:2 (NLT)')
  await expect(scripture).toContainText('Tyndale House Foundation')
  expect((await stored(page)).preferences.bibleVersion).toBe('NLT')

  // The choice carries to the next lesson and survives a reload.
  await page.goto('/learn/keeping-going')
  await expect(picker.getByRole('button', { name: 'NLT, New Living Translation', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(quote).toContainText('always ready to help in times of trouble')
  await page.reload()
  await expect(scripture).toContainText('Psalm 46:1 (NLT)')

  // A value the app does not know falls back to the King James Version.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('terapia.v1'))
    s.preferences.bibleVersion = 'XYZ'
    localStorage.setItem('terapia.v1', JSON.stringify(s))
  })
  await page.reload()
  await expect(scripture).toContainText('Psalm 46:1 (KJV)')
})

test('a thought record: saved as it is written, resumed after a reload, finished, opened and deleted', async ({ page, baseURL }) => {
  const SITUATION = 'Opened my notes the night before the paper. PRIVATE-SIT-7731'
  const THOUGHT = 'I am going to fail and disappoint everyone. PRIVATE-THT-4410'
  const requests = watchRequests(page, baseURL)
  await enter(page)
  await page.goto('/thought-records')
  await expect(page.getByText('Nothing here yet')).toBeVisible()
  await page.getByRole('link', { name: 'Start a thought record' }).click()

  await expect(page.getByText('Thought record · Step 1 of 7')).toBeVisible()
  await page.getByLabel('The situation').fill(SITUATION)
  await page.getByRole('button', { name: 'Next: the thought' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'What went through your mind?' })).toBeFocused()
  await page.getByLabel('The thought', { exact: true }).fill(THOUGHT)
  await page.getByRole('button', { name: 'Catastrophising' }).click()

  // Saved without pressing anything.
  await expect.poll(async () => (await stored(page)).thoughtRecords[0]?.thoughts).toBe(THOUGHT)
  // The chosen pattern is saved a moment after the text, so wait for it too.
  await expect.poll(async () => (await stored(page)).thoughtRecords[0]?.patterns).toEqual(['Catastrophising'])
  expect((await stored(page)).thoughtRecords[0]).toMatchObject({ status: 'draft', step: 1, situation: SITUATION, patterns: ['Catastrophising'] })

  // A reload carries on with the same record, at the same step.
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'What went through your mind?' })).toBeVisible()
  await expect(page.getByLabel('The thought', { exact: true })).toHaveValue(THOUGHT)
  expect((await stored(page)).thoughtRecords).toHaveLength(1)

  // Today offers the paused record first.
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await expect(page.getByRole('list', { name: 'Your thought records' }).getByText('Paused')).toBeVisible()
  await page.goto('/today')
  await page.getByRole('link', { name: 'Continue thought record' }).click()
  await expect(page.getByLabel('The thought', { exact: true })).toHaveValue(THOUGHT)

  await page.getByRole('button', { name: 'Next: the feeling' }).click()
  await page.getByRole('button', { name: 'Anxious' }).click()
  await setSlider(page, 'How strong is the feeling right now?', 2)
  await page.getByRole('button', { name: 'Next: the evidence' }).click()
  await expect(page.getByText(THOUGHT)).toBeVisible()
  await page.getByLabel('What supports it').fill('Two topics are left. I did poorly in the last test.')
  await page.getByRole('button', { name: 'Next: the other side' }).click()
  await page.getByLabel('What does not fully support it').fill('I have covered eight topics out of ten. I passed this course last term.')
  await page.getByRole('button', { name: 'Next: a balanced view' }).click()
  await page.getByLabel('A more balanced thought').fill('I am worried, but I have covered most of the work. I will revise one topic tonight.')
  await page.getByRole('button', { name: 'Next: the feeling now' }).click()
  await setSlider(page, 'How strong is the feeling now?', -3)
  await page.getByRole('button', { name: 'See the summary' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Your thought record' })).toBeVisible()
  await expect(page.getByText('Before 7 / 10 · After 4 / 10')).toBeVisible()
  await expect(page.getByText('The feeling eased a little.')).toBeVisible()
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Finish and save' }).click()

  await expect(page).toHaveURL(/\/thought-records$/)
  const list = page.getByRole('list', { name: 'Your thought records' })
  await expect(list.getByText('Finished')).toBeVisible()
  await expect(list.getByText('Feeling before 7, after 4 (out of 10)')).toBeVisible()
  const saved = (await stored(page)).thoughtRecords
  expect(saved).toHaveLength(1)
  expect(saved[0]).toMatchObject({ status: 'complete', emotions: ['Anxious'], emotionIntensity: 7, reRating: 4 })

  await list.getByRole('link', { name: 'Open' }).click()
  await expect(page.getByText(SITUATION)).toBeVisible()
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Nothing here yet')).toBeVisible()
  expect((await stored(page)).thoughtRecords).toEqual([])

  // What was written never left the browser.
  expect(requests.offSite()).toEqual([])
  expect(requests.carrying('PRIVATE-SIT-7731')).toEqual([])
  expect(requests.carrying('PRIVATE-THT-4410')).toEqual([])
})

test('a thought record with nothing in it is not kept', async ({ page }) => {
  await enter(page)
  await page.goto('/thought-records/write')
  await page.getByRole('button', { name: 'Next: the thought' }).click()
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await expect(page.getByText('Nothing here yet')).toBeVisible()
  expect((await stored(page)).thoughtRecords).toEqual([])
})

test('a thought record can be paused for grounding and is still there afterwards', async ({ page }) => {
  await enter(page)
  await page.goto('/thought-records/write')
  await page.getByLabel('The situation').fill('The bus was late again.')
  await page.getByRole('button', { name: 'Pause and try grounding' }).click()
  await expect(page).toHaveURL(/\/exercises\/grounding$/)
  expect((await stored(page)).thoughtRecords[0]).toMatchObject({ status: 'draft', situation: 'The bus was late again.' })
})

test('mood check-in: from Today, saved, listed, kept after a reload, deleted', async ({ page }) => {
  await enter(page)
  await page.goto('/today')
  await page.getByRole('link', { name: 'Anxious' }).click()
  await expect(page).toHaveURL(/\/mood\?feeling=Anxious$/)
  await expect(page.getByRole('button', { name: 'Anxious' })).toHaveAttribute('aria-pressed', 'true')

  await setSlider(page, 'How strong is it?', 3)
  await page.getByLabel('Note (optional)').fill('Before the meeting with my supervisor.')
  await page.getByRole('button', { name: 'Save check-in' }).click()
  await expect(page.getByText('Saved. Thank you for checking in with yourself.')).toBeVisible()

  const list = page.getByRole('list', { name: 'Your check-ins' })
  await expect(list.getByRole('listitem')).toHaveCount(1)
  await expect(list).toContainText('Anxious')
  await expect(list).toContainText('8 / 10')
  await expect(list).toContainText('Before the meeting with my supervisor.')
  await expect(page.getByText('They are not a measurement of your health.')).toBeVisible()

  await page.reload()
  await expect(page.getByRole('list', { name: 'Your check-ins' }).getByRole('listitem')).toHaveCount(1)
  await page.getByRole('button', { name: /Delete the check-in/ }).click()
  await expect(page.getByText('None yet.')).toBeVisible()
  expect((await stored(page)).moods).toEqual([])
})

test('mood check-in asks for a feeling, and accepts a word of the person’s own', async ({ page }) => {
  await enter(page)
  await page.goto('/mood')
  await page.getByRole('button', { name: 'Save check-in' }).click()
  await expect(page.locator('#main').getByRole('alert')).toContainText('Choose a feeling')
  await page.getByLabel('Your own word (optional)').fill('Restless')
  await page.getByRole('button', { name: 'Save check-in' }).click()
  await expect(page.getByRole('list', { name: 'Your check-ins' })).toContainText('Restless')
})

test('journal: a prompt, saving as you write, search, tags, reload and delete', async ({ page, baseURL }) => {
  const requests = watchRequests(page, baseURL)
  await enter(page)
  await page.goto('/journal')

  // A prompt that is opened and left untouched is not kept.
  await page.getByRole('button', { name: 'My plan for harder days' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByText('None yet.')).toBeVisible()

  await page.getByRole('button', { name: 'One small step' }).click()
  await expect(page.getByLabel('Title (optional)')).toHaveValue('One small step')
  await page.getByLabel('Your entry').fill('Walked to the junction and back after eating. PRIVATE-JRN-9052')
  await expect.poll(async () => (await stored(page)).journal.length).toBe(1)
  await page.getByRole('button', { name: 'Done' }).click()

  await page.getByRole('button', { name: 'New entry' }).click()
  await page.getByLabel('Your entry').fill('Slept badly again. Woke at three.')
  await page.getByLabel('Tags (optional)').fill('Sleep, night')
  await page.getByRole('button', { name: 'Done' }).click()

  const list = page.getByRole('list', { name: 'Your journal entries' })
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await page.getByLabel('Search your entries').fill('junction')
  await expect(list.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByText('1 of 2 entries shown')).toBeVisible()
  await page.getByLabel('Search your entries').fill('')
  await page.getByRole('group', { name: 'Show entries with a tag' }).getByRole('button', { name: 'sleep' }).click()
  await expect(list.getByRole('listitem')).toHaveCount(1)
  await expect(list).toContainText('Slept badly again')

  await page.reload()
  await expect(page.getByRole('list', { name: 'Your journal entries' }).getByRole('listitem')).toHaveCount(2)

  // Open, change, and the change is kept.
  await page.getByRole('button', { name: 'Open the entry “One small step”' }).click()
  await page.getByLabel('Your entry').fill('Walked to the junction and back. Felt a little lighter.')
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('list', { name: 'Your journal entries' })).toContainText('Felt a little lighter.')

  await page.getByRole('button', { name: 'Delete the entry “One small step”' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('list', { name: 'Your journal entries' }).getByRole('listitem')).toHaveCount(1)
  expect((await stored(page)).journal.map((j) => j.tags)).toEqual([['sleep', 'night']])

  expect(requests.offSite()).toEqual([])
  expect(requests.carrying('PRIVATE-JRN-9052')).toEqual([])
})

test('a lesson can open the journal on its matching prompt', async ({ page }) => {
  await enter(page)
  await page.goto('/journal?prompt=plan')
  await expect(page.getByLabel('Title (optional)')).toHaveValue('My plan for harder days')
  await expect(page.getByLabel('Your entry')).toHaveValue(/My early signs:/)
})

test.describe('settings and privacy', () => {
  const withNotes = () => ({
    thoughtRecords: [
      {
        id: 'tr-1', status: 'complete', step: 7, situation: 'EXPORT-SITUATION-1', thoughts: 'EXPORT-THOUGHT-1', patterns: [], emotions: ['Sad'],
        emotionIntensity: 6, evidenceFor: '', evidenceAgainst: '', balancedThought: 'EXPORT-BALANCED-1', reRating: 5, occurredAt: at(), createdAt: at(), updatedAt: at(),
      },
    ],
    moods: [{ id: 'm-1', emotion: 'Tired', intensity: 4, note: 'EXPORT-MOOD-1', occurredAt: at() }],
    journal: [{ id: 'j-1', title: 'EXPORT-TITLE-1', body: 'EXPORT-BODY-1', tags: ['work'], occurredAt: at(), createdAt: at(), updatedAt: at() }],
  })

  test('larger text and less motion apply to the whole app and are remembered', async ({ page }) => {
    await enter(page)
    await page.goto('/settings')
    const html = page.locator('html')
    const before = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))
    await page.getByLabel('Larger text').check()
    await expect(html).toHaveClass(/large-text/)
    expect(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))).toBeGreaterThan(before)
    await expectNoSidewaysScroll(page)
    await page.getByLabel('Less motion').check()
    await expect(html).toHaveClass(/reduced-motion/)

    await page.goto('/today')
    await expect(html).toHaveClass(/large-text/)
    await expect(html).toHaveClass(/reduced-motion/)
    await expectNoSidewaysScroll(page)
  })

  test('the name can be changed', async ({ page }) => {
    await enter(page)
    await page.goto('/settings')
    await page.getByLabel('Name or nickname (optional)').fill('Ngozi')
    await page.getByRole('button', { name: 'Save name' }).click()
    await expect(page.getByText('Saved.', { exact: true })).toBeVisible()
    await page.goto('/today')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Take a quiet moment, Ngozi')
  })

  test('download gives one file with everything in it', async ({ page }) => {
    await enter(page, withNotes())
    await page.goto('/settings')
    await expect(page.getByText('1 thought record, 1 mood check-in, 1 journal entry')).toBeVisible()
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download my data' }).click()])
    expect(download.suggestedFilename()).toMatch(/^terapia-my-data-\d{4}-\d{2}-\d{2}\.json$/)
    const file = JSON.parse(fs.readFileSync(await download.path(), 'utf8'))
    expect(file).toMatchObject({ app: 'Terapia', format: 1 })
    const text = JSON.stringify(file.data)
    for (const piece of ['EXPORT-SITUATION-1', 'EXPORT-THOUGHT-1', 'EXPORT-BALANCED-1', 'EXPORT-MOOD-1', 'EXPORT-TITLE-1', 'EXPORT-BODY-1', 'age_18_plus']) {
      expect(text, `the file should contain ${piece}`).toContain(piece)
    }
    await expect(page.getByText('Your file has been saved to this device.')).toBeVisible()
  })

  test('the agreement is shown with its date, and delete everything removes it all', async ({ page }) => {
    await enter(page, withNotes())
    await page.goto('/settings')
    const agreement = page.locator('section', { has: page.getByRole('heading', { name: 'Your agreement' }) })
    await expect(agreement.getByRole('listitem')).toHaveCount(3)
    await expect(agreement).toContainText('I am 18 or older.')
    await expect(agreement).toContainText(/Agreed on \d+ \w+ \d{4}/)

    await page.getByRole('button', { name: 'Delete everything' }).click()
    const dialog = page.getByRole('dialog', { name: 'Delete everything?' })
    await expect(dialog).toContainText('1 thought record, 1 mood check-in, 1 journal entry')
    await dialog.getByRole('button', { name: 'Keep my data' }).click()
    await expect(dialog).toBeHidden()
    expect((await stored(page)).journal).toHaveLength(1)

    await page.getByRole('button', { name: 'Delete everything' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('A quiet place')
    expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({})

    await page.goto('/today')
    await expect(page).toHaveURL(/\/welcome\?next=%2Ftoday$/)
  })
})

test('odd data left in the browser does not break the app', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('terapia.v1', '{"version":1,"moods":"oops","consents":'))
  const errors = watchErrors(page)
  await page.goto('/today')
  await expect(page).toHaveURL(/\/welcome/)
  expect(errors).toEqual([])
})

test('state written by an older build still opens', async ({ page }) => {
  const old = freshState()
  delete old.exerciseProgress
  delete old.preferences
  await page.addInitScript((s) => localStorage.setItem('terapia.v1', JSON.stringify(s)), old)
  await page.goto('/today')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Take a quiet moment, Amaka')
})
