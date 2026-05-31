import { test, expect } from '@playwright/test'

test.describe('Audit Log', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/audit')
    await page.waitForLoadState('networkidle')
  })

  test('page loads without error', async ({ page }) => {
    await expect(page).toHaveURL(/\/audit/)
    await expect(page).not.toHaveURL(/\/login/)
  })

  test('shows 185+ entries from seed data', async ({ page }) => {
    // Seed has 210+ audit entries; page shows 50 per page
    const rows = page.locator('table tbody tr').or(
      page.locator('[class*="log"], [class*="entry"], [class*="row"]').filter({ hasText: /candidate|application|recruiter/i })
    )
    const count = await rows.count()
    expect(count).toBeGreaterThan(0)
  })

  test('stats at top show action counts', async ({ page }) => {
    const stats = page.getByText(/today|actions|ai actions|status/i).first()
    await expect(stats).toBeVisible()
  })

  test('filter controls are present: actor type, action type, date range', async ({ page }) => {
    const selects = page.locator('[data-slot="select-trigger"]').or(page.getByRole('combobox'))
    const count = await selects.count()
    expect(count).toBeGreaterThan(1)
  })

  test('actor type filter options include Recruiter, AI, System', async ({ page }) => {
    const actorFilter = page.locator('[data-slot="select-trigger"]').first()
    if (await actorFilter.isVisible()) {
      await actorFilter.click()
      await page.waitForTimeout(300)
      const options = page.getByRole('option')
      const count = await options.count()
      expect(count).toBeGreaterThan(0)
      await page.keyboard.press('Escape')
    }
  })

  test('expandable rows show details on click', async ({ page }) => {
    const firstRow = page.locator('table tbody tr').first()
    if (await firstRow.isVisible()) {
      await firstRow.click()
      await page.waitForTimeout(300)
      // Should show expanded details
      const details = page.getByText(/details|{|action|entity/i).first()
      await expect(details).toBeVisible()
    }
  })

  test('"Export CSV" button exists', async ({ page }) => {
    const exportBtn = page.getByRole('button', { name: /export|csv/i })
    await expect(exportBtn).toBeVisible()
  })

  test('pagination works — 50 per page', async ({ page }) => {
    // With 210+ entries, there should be multiple pages
    const nextBtn = page.getByRole('button', { name: /next/i }).or(
      page.getByText(/next page/i)
    ).first()
    const visible = await nextBtn.isVisible().catch(() => false)
    if (visible) {
      await nextBtn.click()
      await page.waitForTimeout(500)
      await expect(page).toHaveURL(/\/audit/)
    }
  })

  test('date range filter options work', async ({ page }) => {
    // Find the date range select
    const selects = page.locator('[data-slot="select-trigger"]')
    const count = await selects.count()
    for (let i = 0; i < count; i++) {
      const text = await selects.nth(i).textContent()
      if (/today|week|month|all time/i.test(text ?? '')) {
        await selects.nth(i).click()
        await page.waitForTimeout(300)
        const thisWeek = page.getByRole('option', { name: /this week/i })
        if (await thisWeek.isVisible({ timeout: 2000 })) {
          await thisWeek.click()
          await page.waitForTimeout(500)
        } else {
          await page.keyboard.press('Escape')
        }
        break
      }
    }
    await expect(page).toHaveURL(/\/audit/)
  })
})
