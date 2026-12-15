import { test, expect } from '@playwright/test'
import { DEMO_PASSWORD, DEMO_USER, expectNoSidewaysScroll, expectOneH1, signIn, watchErrors } from './helpers.mjs'

test.describe('signed out', () => {
  test('a protected screen sends a visitor to sign in, then back to where they were going', async ({ page }) => {
    // The account exists but nobody is signed in.
    await page.addInitScript(
      ([u, pw]) => {
        localStorage.setItem('aceminds.demo.accounts', JSON.stringify({ [u.email]: u }))
        localStorage.setItem('aceminds.demo.passwords', JSON.stringify({ [u.email]: pw }))
      },
      [DEMO_USER, DEMO_PASSWORD],
    )
    await page.goto('/practice?subject=math')
    await expect(page).toHaveURL(/\/login\?next=/)
    await page.locator('input[name="email"]').fill(DEMO_USER.email)
    await page.locator('input[name="password"]').fill(DEMO_PASSWORD)
    await page.locator('button[type="submit"]').click()
    await expect(page).toHaveURL(/\/practice\?subject=math/)
    // The subject in the link was honoured: the topic step for Mathematics is showing.
    await expect(page.getByRole('heading', { level: 1, name: 'Mathematics' })).toBeVisible()
  })

  test('a new visitor can register, set up and reach the dashboard', async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto('/register')
    await page.locator('input[name="fullName"]').fill('Bola New')
    await page.locator('input[name="email"]').fill('bola@example.test')
    await page.locator('input[name="password"]').fill(DEMO_PASSWORD)
    await page.locator('input[name="confirm"]').fill(DEMO_PASSWORD)
    await page.locator('button[type="submit"]').click()
    await expect(page).toHaveURL(/\/onboarding/)
    await expectOneH1(page)
    await expectNoSidewaysScroll(page)

    // Pick the exam and three more subjects, then finish.
    await page.getByRole('radio', { name: /JAMB UTME/ }).click()
    for (const name of ['Mathematics', 'Physics', 'Chemistry']) {
      const chip = page.getByRole('button', { name, exact: true })
      await chip.click()
      await expect(chip).toHaveAttribute('aria-pressed', 'true')
    }
    await page.getByRole('button', { name: /Go to my dashboard/ }).click()
    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Bola')

    // The account survives a reload, and setup is not asked for twice.
    await page.reload()
    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Bola')
    expect(errors).toEqual([])
  })
})

test.describe('signed in', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  for (const path of ['/dashboard', '/practice', '/mock', '/mistakes', '/progress', '/settings', '/upgrade']) {
    test(`${path} renders with one main heading and fits the screen`, async ({ page }) => {
      const errors = watchErrors(page)
      await page.goto(path)
      await expect(page.locator('h1')).toBeVisible()
      await expectOneH1(page)
      await expectNoSidewaysScroll(page)
      expect(errors).toEqual([])
    })
  }

  test('practice: pick a subject, answer, see the result, reach the summary', async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto('/practice')
    await page.getByRole('button', { name: 'Practise Mathematics' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Mathematics' })).toBeVisible()
    await page.getByRole('button', { name: /All topics — mixed practice/ }).click()

    const options = page.getByRole('radiogroup', { name: 'Answer options' }).getByRole('radio')
    await expect(options.first()).toBeVisible()
    const check = page.getByRole('button', { name: 'Check answer' })
    await expect(check).toBeDisabled() // nothing picked yet

    // Answer every question in the set, first option each time.
    for (let i = 0; i < 20; i++) {
      await options.first().click()
      await expect(options.first()).toHaveAttribute('aria-checked', 'true')
      await check.click()
      const next = page.getByRole('button', { name: /Next question|See my results/ })
      await expect(next).toBeVisible()
      await expectNoSidewaysScroll(page)
      const last = (await next.innerText()).includes('See my results')
      await next.click()
      if (last) break
    }
    await expect(page.getByText('Practice complete')).toBeVisible()
    await expectOneH1(page)
    expect(errors).toEqual([])
  })

  test('a question with a diagram shows it, fitted to the screen, with a larger view', async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto('/practice')
    await page.getByRole('button', { name: 'Practise Mathematics' }).click()
    await page.getByRole('button', { name: /Geometry/ }).click()

    const picture = page.getByTestId('question-pictures').getByRole('img')
    await expect(picture).toBeVisible()
    await expect(picture).toHaveAttribute('alt', /circle with centre O/)
    // The file really loaded, and it is no wider than the screen.
    await expect.poll(() => picture.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true)
    await expectNoSidewaysScroll(page)

    await page.getByRole('button', { name: /Open a larger view/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Picture, larger view' })
    await expect(dialog.getByRole('img')).toBeVisible()
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(dialog).toBeHidden()

    // The question can still be answered with the picture in place.
    await page.getByRole('radiogroup', { name: 'Answer options' }).getByRole('radio').nth(1).click()
    await page.getByRole('button', { name: 'Check answer' }).click()
    await expect(page.getByRole('button', { name: /Next question|See my results/ })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('mock: start, answer, submit, land on a result that survives a reload', async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto('/mock')
    await page.getByRole('button', { name: /Start mock exam/ }).click()
    const timer = page.getByLabel(/Time remaining/)
    await expect(timer).toBeVisible()

    const options = page.getByRole('radiogroup').getByRole('radio')
    await options.first().click()
    await expect(page.getByRole('navigation', { name: 'Question navigator' }).getByLabel(/Question 1, answered/)).toBeVisible()
    await expectNoSidewaysScroll(page)

    // Cross out an option, then bring it back.
    await page.getByLabel('Cross out option C').click()
    await expect(page.getByLabel('Bring option C back')).toBeVisible()
    await page.getByLabel('Bring option C back').click()
    await expect(page.getByLabel('Cross out option C')).toBeVisible()

    // The calculator opens, works and closes without touching the paper.
    await page.getByRole('button', { name: 'Calculator' }).click()
    const calc = page.getByRole('dialog', { name: 'Calculator' })
    await expect(calc).toBeVisible()
    for (const key of ['7', 'Multiply', '8', 'Equals']) await calc.getByRole('button', { name: key, exact: true }).click()
    await expect(calc.getByLabel(/^Calculator shows 56$/)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(calc).toBeHidden()

    // An answer survives a reload in the middle of the paper: the start screen offers to resume.
    await page.reload()
    await page.getByRole('button', { name: 'Resume mock' }).click()
    await expect(page.getByRole('navigation', { name: 'Question navigator' }).getByLabel(/Question 1, answered/)).toBeVisible()

    await page.getByRole('button', { name: 'Submit exam' }).click()
    await page.getByRole('button', { name: 'Submit now' }).click()
    await expect(page).toHaveURL(/\/results\//)
    await expect(page.locator('h1')).toBeVisible()
    await expectOneH1(page)
    const url = page.url()
    await page.reload()
    await expect(page).toHaveURL(url)
    await expect(page.locator('h1')).toBeVisible()

    // Sharing copies a message with the score and the site address, and nothing personal.
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.evaluate(() => {
      // No share sheet in a test browser: force the copy path on every platform.
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
    })
    await page.getByRole('button', { name: 'Share my score' }).click()
    await expect(page.getByText(/^Copied\./)).toBeVisible()
    const shared = await page.evaluate(() => navigator.clipboard.readText())
    expect(shared).toMatch(/^I scored .+ on a JAMB UTME mock exam on AceMinds\./)
    expect(shared).toContain('https://aceminds.name.ng/')
    expect(shared).not.toMatch(/Ada|example\.test|results\//)
    expect(errors).toEqual([])
  })

  test('upgrade shows both paid plans with their prices', async ({ page }) => {
    await page.goto('/upgrade')
    await expect(page.getByRole('button', { name: 'Upgrade to Basic' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Upgrade to Premium' })).toBeVisible()
    await expect(page.getByText('₦1,500').first()).toBeVisible()
    await expect(page.getByText('₦10,000').first()).toBeVisible()
    await expect(page.getByText(/Early pricing/i)).toHaveCount(0)
  })

  test('settings: sign out returns to the public site and locks the app again', async ({ page }) => {
    await page.goto('/settings')
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page).not.toHaveURL(/\/settings/)
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login/)
  })
})
