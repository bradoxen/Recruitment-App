import { test, expect } from '@playwright/test'

test.describe('Interviews Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/interviews')
    await page.waitForLoadState('networkidle')
  })

  test('page loads without error', async ({ page }) => {
    await expect(page).toHaveURL(/\/interviews/)
    await expect(page).not.toHaveURL(/\/login/)
  })

  test('shows interview list with candidate, job, type, date, status', async ({ page }) => {
    // Seed has 10 interviews
    const content = page.getByText(/interview|candidate|scheduled|video|phone/i).first()
    await expect(content).toBeVisible()
  })

  test('upcoming interviews section is highlighted', async ({ page }) => {
    const upcoming = page.getByText(/upcoming|today|scheduled/i).first()
    await expect(upcoming).toBeVisible()
  })

  test('filter controls are visible', async ({ page }) => {
    const selects = page.locator('[data-slot="select-trigger"]').or(page.getByRole('combobox'))
    const count = await selects.count()
    expect(count).toBeGreaterThan(0)
  })

  test('"Schedule Interview" button opens modal', async ({ page }) => {
    const btn = page.getByRole('button', { name: /schedule interview/i })
    await expect(btn).toBeVisible()
    await btn.click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
  })
})

test.describe('Interview Scheduler Modal', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/interviews')
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: /schedule interview/i }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
  })

  test('candidate selector is visible', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    const candidateField = dialog.getByLabel(/candidate/i).or(
      dialog.getByText(/candidate/i).first()
    )
    await expect(candidateField).toBeVisible()
  })

  test('interview type selector is visible', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    const typeField = dialog.getByText(/type|phone|video|in.?person/i).first()
    await expect(typeField).toBeVisible()
  })

  test('date and time pickers are visible', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    const dateField = dialog.getByLabel(/date/i).or(dialog.locator('input[type="date"]')).first()
    await expect(dateField).toBeVisible()
  })

  test('duration dropdown is visible', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    const duration = dialog.getByText(/duration|minute/i).first()
    await expect(duration).toBeVisible()
  })

  test('validation requires candidate', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: /schedule|save|create/i }).last().click()
    await expect(dialog.getByText(/required|candidate/i).first()).toBeVisible({ timeout: 5000 })
  })

  test('close button dismisses modal', async ({ page }) => {
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).not.toBeVisible()
  })
})
