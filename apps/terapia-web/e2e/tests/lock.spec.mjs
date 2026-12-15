import { test, expect } from '@playwright/test'
import { STORAGE_KEY, enter, expectCrisisOneTapAway, expectNoSidewaysScroll, expectOneH1, stored, watchErrors, watchRequests } from './helpers.mjs'

const LOCKED_KEY = 'terapia.v1.locked'
const PASSCODE = 'river stone 42'
const at = () => new Date().toISOString()

const withJournal = () => ({ journal: [{ id: 'j-1', title: 'LOCK-TITLE', body: 'LOCK-SECRET-BODY', tags: [], occurredAt: at(), createdAt: at(), updatedAt: at() }] })

const raw = (page) => page.evaluate(([plain, locked]) => ({ plain: localStorage.getItem(plain), locked: localStorage.getItem(locked) }), [STORAGE_KEY, LOCKED_KEY])

async function turnOnLock(page, passcode = PASSCODE) {
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Set a passcode' }).click()
  await page.getByLabel('New passcode', { exact: true }).fill(passcode)
  await page.getByLabel('New passcode, again').fill(passcode)
  await page.getByLabel('I understand that a forgotten passcode cannot be reset.').check()
  await page.getByRole('button', { name: 'Turn on the lock' }).click()
  await expect(page.getByText('The lock is on. Terapia will ask for your passcode each time it is opened.')).toBeVisible()
}

test('setting a passcode needs six characters, a match and an acknowledgement', async ({ page }) => {
  await enter(page, withJournal())
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Set a passcode' }).click()
  const form = page.getByRole('form', { name: 'Set a passcode' })
  await expect(form.getByText('If you forget this passcode, nobody can open your notes.')).toBeVisible()

  await form.getByLabel('New passcode', { exact: true }).fill('abc')
  await form.getByLabel('New passcode, again').fill('abc')
  await form.getByRole('button', { name: 'Turn on the lock' }).click()
  await expect(form.getByRole('alert').filter({ hasText: 'Use at least 6 characters' })).toHaveCount(1)

  await form.getByLabel('New passcode', { exact: true }).fill(PASSCODE)
  await form.getByLabel('New passcode, again').fill('river stone 43')
  await form.getByRole('button', { name: 'Turn on the lock' }).click()
  await expect(form.getByText('The two passcodes are not the same.')).toBeVisible()

  await form.getByLabel('New passcode, again').fill(PASSCODE)
  await form.getByRole('button', { name: 'Turn on the lock' }).click()
  await expect(form.getByText('Tick the box to say you understand')).toBeVisible()
  expect((await raw(page)).locked).toBeNull()

  await form.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('button', { name: 'Set a passcode' })).toBeVisible()
  expect((await raw(page)).locked).toBeNull()
  await expectNoSidewaysScroll(page)
})

test('with the lock on, notes are sealed on the device, asked for on opening, and opened only by the passcode', async ({ page, baseURL }) => {
  const errors = watchErrors(page)
  const requests = watchRequests(page, baseURL)
  await enter(page, withJournal())
  await turnOnLock(page)

  // Nothing readable is left in the browser's storage: not the notes, not the passcode.
  const kept = await raw(page)
  expect(kept.plain).toBeNull()
  expect(kept.locked).toBeTruthy()
  expect(kept.locked).not.toContain('LOCK-SECRET-BODY')
  expect(kept.locked).not.toContain('LOCK-TITLE')
  expect(kept.locked).not.toContain(PASSCODE)
  expect(JSON.parse(kept.locked)).toMatchObject({ v: 1, kdf: 'PBKDF2-SHA256', iterations: 600000 })

  // Still open in this tab, and what is written next is sealed too.
  await page.getByRole('link', { name: 'Journal' }).first().click()
  await expect(page.getByText('LOCK-TITLE')).toBeVisible()
  await page.getByRole('link', { name: 'Mood' }).first().click()
  await page.getByRole('button', { name: 'Tired', exact: true }).click()
  await page.getByLabel('Note (optional)').fill('LOCK-MOOD-NOTE')
  await page.getByRole('button', { name: 'Save check-in' }).click()
  await expect(page.getByRole('list', { name: 'Your check-ins' })).toContainText('LOCK-MOOD-NOTE')
  await expect.poll(async () => (await raw(page)).locked !== kept.locked).toBe(true)
  const after = await raw(page)
  expect(after.plain).toBeNull()
  expect(after.locked).not.toContain('LOCK-MOOD-NOTE')

  // Opening Terapia again asks for the passcode, on the page the person asked for.
  await page.goto('/journal')
  await expect(page.getByRole('heading', { level: 1, name: 'Your notes are locked' })).toBeVisible()
  await expect(page).toHaveURL(/\/journal$/)
  await expect(page.getByText('LOCK-TITLE')).toHaveCount(0)
  expect(await page.content()).not.toContain('LOCK-SECRET-BODY')
  await expectOneH1(page)
  await expectNoSidewaysScroll(page)
  await expectCrisisOneTapAway(page)
  await expect(page.getByLabel('Passcode')).toBeFocused()

  await page.getByLabel('Passcode').fill('not the passcode')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByText('That passcode did not open your notes. Check it and try again.')).toBeVisible()
  await expect(page.getByText('LOCK-TITLE')).toHaveCount(0)

  await page.getByLabel('Passcode').fill(PASSCODE)
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Journal' })).toBeVisible()
  await expect(page.getByText('LOCK-TITLE')).toBeVisible()
  await page.goto('/mood')
  await page.getByLabel('Passcode').fill(PASSCODE)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('list', { name: 'Your check-ins' })).toContainText('LOCK-MOOD-NOTE')

  expect(requests.offSite()).toEqual([])
  expect(requests.carrying(PASSCODE)).toEqual([])
  expect(requests.carrying(encodeURIComponent(PASSCODE))).toEqual([])
  expect(errors).toEqual([])
})

test('while locked, crisis support, grounding, breathing and the public pages open without the passcode', async ({ page }) => {
  await enter(page, withJournal())
  await turnOnLock(page)
  for (const [path, heading] of [
    ['/crisis', 'You do not have to carry this alone'],
    ['/exercises/grounding', /grounding/i],
    ['/exercises/breathing', /breathing/i],
    ['/help', 'How to use Terapia'],
    ['/', /A quiet place/],
  ]) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
    await expect(page.getByLabel('Passcode')).toHaveCount(0)
    await expectCrisisOneTapAway(page)
  }
  // And a locked private screen is one tap from crisis support.
  await page.goto('/today')
  await expect(page.getByRole('heading', { level: 1, name: 'Your notes are locked' })).toBeVisible()
  await page.locator('header').getByRole('link', { name: 'Crisis support' }).click()
  await expect(page.locator('main a[href="tel:112"]')).toBeVisible()
})

test('"Lock now" in the bar and in Settings closes the notes at once', async ({ page }) => {
  await enter(page, withJournal())
  await turnOnLock(page)
  await page.goto('/journal')
  await page.getByLabel('Passcode').fill(PASSCODE)
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByText('LOCK-TITLE')).toBeVisible()
  // The bar has room for the lock button from tablet width up; a phone uses Settings.
  if (page.viewportSize().width >= 600) {
    await page.getByRole('button', { name: 'Lock my notes now' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Your notes are locked' })).toBeVisible()
    await expect(page.getByText('LOCK-TITLE')).toHaveCount(0)
    await page.getByLabel('Passcode').fill(PASSCODE)
    await page.getByRole('button', { name: 'Unlock' }).click()
    await expect(page.getByText('LOCK-TITLE')).toBeVisible()
  }
  await page.goto('/settings')
  await page.getByLabel('Passcode').fill(PASSCODE)
  await page.getByRole('button', { name: 'Unlock' }).click()
  await page.getByRole('button', { name: 'Lock now' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Your notes are locked' })).toBeVisible()
})

test('the passcode can be changed, and the lock can be turned off, only with the current passcode', async ({ page }) => {
  await enter(page, withJournal())
  await turnOnLock(page)

  await page.getByRole('button', { name: 'Change passcode' }).click()
  let form = page.getByRole('form', { name: 'Change passcode' })
  await form.getByLabel('Current passcode').fill('wrong wrong wrong')
  await form.getByLabel('New passcode', { exact: true }).fill('lantern bread 7')
  await form.getByLabel('New passcode, again').fill('lantern bread 7')
  await form.getByLabel('I understand that a forgotten passcode cannot be reset.').check()
  await form.getByRole('button', { name: 'Change passcode' }).click()
  await expect(form.getByText('The current passcode is not right.')).toBeVisible()
  await form.getByLabel('Current passcode').fill(PASSCODE)
  await form.getByRole('button', { name: 'Change passcode' }).click()
  await expect(page.getByText('Your passcode has been changed.')).toBeVisible()

  await page.goto('/journal')
  await page.getByLabel('Passcode').fill(PASSCODE)
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByText('That passcode did not open your notes.')).toBeVisible()
  await page.getByLabel('Passcode').fill('lantern bread 7')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByText('LOCK-TITLE')).toBeVisible()

  await page.goto('/settings')
  await page.getByLabel('Passcode').fill('lantern bread 7')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await page.getByRole('button', { name: 'Turn off the lock' }).click()
  form = page.getByRole('form', { name: 'Turn off the lock' })
  await form.getByLabel('Current passcode').fill(PASSCODE)
  await form.getByRole('button', { name: 'Turn off the lock' }).click()
  await expect(form.getByText('That passcode is not right.')).toBeVisible()
  expect((await raw(page)).locked).toBeTruthy()
  await form.getByLabel('Current passcode').fill('lantern bread 7')
  await form.getByRole('button', { name: 'Turn off the lock' }).click()
  await expect(page.getByText('The lock is off. Your notes are no longer sealed.')).toBeVisible()

  const kept = await raw(page)
  expect(kept.locked).toBeNull()
  expect((await stored(page)).journal[0].body).toBe('LOCK-SECRET-BODY')
  await page.goto('/journal')
  await expect(page.getByText('LOCK-TITLE')).toBeVisible()
})

test('a forgotten passcode cannot be reset: the only way on is to delete everything', async ({ page }) => {
  await enter(page, withJournal())
  await turnOnLock(page)
  await page.goto('/today')
  await page.getByRole('button', { name: 'Forgotten your passcode?' }).click()
  await expect(page.getByText(/there is no way to reset it/)).toBeVisible()
  await page.getByRole('button', { name: 'Delete everything and start again' }).click()
  const dialog = page.getByRole('dialog', { name: 'Delete everything?' })
  await dialog.getByRole('button', { name: 'Keep it' }).click()
  expect((await raw(page)).locked).toBeTruthy()

  await page.getByRole('button', { name: 'Delete everything and start again' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A quiet place')
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({})
  await page.goto('/journal')
  await expect(page).toHaveURL(/\/welcome\?next=%2Fjournal$/)
})

test('a damaged sealed copy asks for the passcode and never shows an error page', async ({ page }) => {
  const errors = watchErrors(page)
  await page.addInitScript((key) => localStorage.setItem(key, '{"v":1,"kdf":"PBKDF2-SHA256","salt":"x"'), LOCKED_KEY)
  await page.goto('/today')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expectCrisisOneTapAway(page)
  expect(errors).toEqual([])
})

test('notes under a passcode close after five minutes out of sight, and not before', async ({ page }) => {
  await page.clock.install()
  await enter(page, withJournal())
  await turnOnLock(page)
  await page.getByRole('link', { name: 'Journal' }).first().click()
  await expect(page.getByText('LOCK-TITLE')).toBeVisible()

  const setVisible = (visible) =>
    page.evaluate((v) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'visible' : 'hidden') })
      document.dispatchEvent(new Event('visibilitychange'))
    }, visible)

  // A short look at another app leaves the notes open.
  await setVisible(false)
  await page.clock.fastForward('02:00')
  await setVisible(true)
  await expect(page.getByText('LOCK-TITLE')).toBeVisible()

  await setVisible(false)
  await page.clock.fastForward('05:01')
  await setVisible(true)
  await expect(page.getByRole('heading', { level: 1, name: 'Your notes are locked' })).toBeVisible()
  await expect(page.getByText('LOCK-TITLE')).toHaveCount(0)
})
