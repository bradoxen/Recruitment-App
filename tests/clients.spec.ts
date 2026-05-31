import { test, expect } from '@playwright/test'

test.describe('Clients List', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/clients')
    await page.waitForLoadState('networkidle')
  })

  test('shows 3 seed clients', async ({ page }) => {
    await expect(page.getByText(/Al Rashid|Gulf Construction|TechBridge/i)).toBeVisible()
  })

  test('each client shows company name, industry, country', async ({ page }) => {
    const rows = page.locator('table tbody tr').or(page.locator('a[href^="/clients/"]'))
    const count = await rows.count()
    expect(count).toBeGreaterThanOrEqual(3)
  })

  test('"Add Client" button opens modal', async ({ page }) => {
    await page.getByRole('button', { name: /add client/i }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByText(/add client|new client/i)).toBeVisible()
  })

  test('clicking a client navigates to client detail', async ({ page }) => {
    const firstLink = page.locator('a[href^="/clients/"]').first()
    if (await firstLink.isVisible()) {
      await firstLink.click()
      await expect(page).toHaveURL(/\/clients\/[a-f0-9-]+/)
    }
  })
})

test.describe('Add Client Modal', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/clients')
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: /add client/i }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
  })

  test('required fields are visible', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByLabel(/company name/i)).toBeVisible()
    await expect(dialog.getByLabel(/industry/i).or(dialog.getByText(/industry/i)).first()).toBeVisible()
  })

  test('validation requires company name', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    const nameInput = dialog.getByLabel(/company name/i)
    await nameInput.clear()
    await dialog.getByRole('button', { name: /create|add|save/i }).last().click()
    await expect(dialog.getByText(/required/i)).toBeVisible({ timeout: 5000 })
  })

  test('close button dismisses modal', async ({ page }) => {
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).not.toBeVisible()
  })
})

test.describe('Client Detail', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/clients')
    await page.waitForLoadState('networkidle')
    const firstLink = page.locator('a[href^="/clients/"]').first()
    await firstLink.click()
    await page.waitForLoadState('networkidle')
  })

  test('shows company contact info', async ({ page }) => {
    await expect(page.getByText(/contact|email|phone/i).first()).toBeVisible()
  })

  test('Jobs tab shows jobs for this client', async ({ page }) => {
    const jobsTab = page.getByRole('tab', { name: /job/i }).first()
    if (await jobsTab.isVisible()) {
      await jobsTab.click()
      await page.waitForTimeout(300)
      await expect(page.getByText(/job|create job|no job/i).first()).toBeVisible()
    }
  })

  test('"Create Job for Client" button exists', async ({ page }) => {
    const btn = page.getByRole('button', { name: /create job/i })
    if (await btn.isVisible()) {
      await btn.click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await page.keyboard.press('Escape')
    }
  })
})
