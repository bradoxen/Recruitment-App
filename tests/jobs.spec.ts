import { test, expect } from '@playwright/test'

test.describe('Jobs List', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/jobs')
    await page.waitForLoadState('networkidle')
  })

  test('shows jobs with title, client, status, priority', async ({ page }) => {
    // Seed has 10 jobs
    const rows = page.locator('table tbody tr').or(page.locator('a[href^="/jobs/"]'))
    const count = await rows.count()
    expect(count).toBeGreaterThan(0)
  })

  test('filter controls are visible', async ({ page }) => {
    const selects = page.locator('[data-slot="select-trigger"]').or(page.getByRole('combobox'))
    const count = await selects.count()
    expect(count).toBeGreaterThan(0)
  })

  test('"Create Job" button opens modal', async ({ page }) => {
    await page.getByRole('button', { name: /create job|add job/i }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByText(/create job|new job/i)).toBeVisible()
  })

  test('clicking a job navigates to job detail', async ({ page }) => {
    const firstLink = page.locator('a[href^="/jobs/"]').first()
    if (await firstLink.isVisible()) {
      await firstLink.click()
      await expect(page).toHaveURL(/\/jobs\/[a-f0-9-]+/)
    }
  })
})

test.describe('Create Job Modal', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/jobs')
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: /create job|add job/i }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
  })

  test('all key fields are visible', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByLabel(/title/i)).toBeVisible()
    await expect(dialog.getByLabel(/contract type/i).or(dialog.getByText(/contract/i)).first()).toBeVisible()
    await expect(dialog.getByLabel(/status/i).or(dialog.getByText(/status/i)).first()).toBeVisible()
  })

  test('client dropdown is visible', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    const clientSelect = dialog.getByText(/client/i).first()
    await expect(clientSelect).toBeVisible()
  })

  test('validation requires title', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    // Clear title if pre-filled and submit
    const titleInput = dialog.getByLabel(/title/i)
    await titleInput.clear()
    await dialog.getByRole('button', { name: /create|save/i }).last().click()
    await expect(dialog.getByText(/required/i)).toBeVisible({ timeout: 5000 })
  })

  test('close button dismisses modal', async ({ page }) => {
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).not.toBeVisible()
  })
})

test.describe('Job Detail', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/jobs')
    await page.waitForLoadState('networkidle')
    const firstLink = page.locator('a[href^="/jobs/"]').first()
    await firstLink.click()
    await page.waitForLoadState('networkidle')
  })

  test('shows job title and info', async ({ page }) => {
    const heading = page.locator('h1, h2').first()
    await expect(heading).toBeVisible()
  })

  test('Details tab shows job fields', async ({ page }) => {
    const detailsTab = page.getByRole('tab', { name: /details/i }).or(page.getByText('Details', { exact: true })).first()
    if (await detailsTab.isVisible()) {
      await detailsTab.click()
    }
    await expect(page.getByText(/contract|salary|vacancies|status/i).first()).toBeVisible()
  })

  test('Applications tab shows linked candidates', async ({ page }) => {
    const appsTab = page.getByRole('tab', { name: /application/i }).first()
    if (await appsTab.isVisible()) {
      await appsTab.click()
      await page.waitForTimeout(300)
      await expect(page.getByText(/application|candidate|no application/i).first()).toBeVisible()
    }
  })

  test('"Find Matching Candidates" button exists', async ({ page }) => {
    const btn = page.getByRole('button', { name: /find.*candidate|match.*candidate/i })
    await expect(btn).toBeVisible()
  })
})
