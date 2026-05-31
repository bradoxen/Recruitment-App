import { test, expect } from '@playwright/test'

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard')
    await page.waitForLoadState('networkidle')
  })

  test('stats cards show real numbers, not all zeros', async ({ page }) => {
    // At least one stats card should have a non-zero number
    const cards = page.locator('[data-slot="card"]').or(page.locator('.rounded-xl'))
    await expect(cards.first()).toBeVisible()

    // Candidates stat card
    const candidatesCard = page.getByText(/candidate/i).first()
    await expect(candidatesCard).toBeVisible()

    // Find a number > 0 somewhere on the page (seed has 50 candidates, 10 jobs etc.)
    const numbers = page.getByText(/^[1-9]\d*$/)
    await expect(numbers.first()).toBeVisible()
  })

  test('pending action cards are visible', async ({ page }) => {
    await expect(page.getByText(/pending review/i).or(page.getByText(/awaiting reply/i)).or(page.getByText(/this week/i))).toBeVisible()
  })

  test('stat cards are clickable links', async ({ page }) => {
    // Stat cards should be wrapped in links
    const statLinks = page.locator('a[href="/candidates"], a[href="/jobs"], a[href="/messages"], a[href="/interviews"]')
    const count = await statLinks.count()
    expect(count).toBeGreaterThan(0)
  })

  test('clicking candidates stat card navigates to /candidates', async ({ page }) => {
    const link = page.locator('a[href="/candidates"]').first()
    await expect(link).toBeVisible()
    await link.click()
    await expect(page).toHaveURL(/\/candidates/)
  })

  test('recent activity feed shows entries', async ({ page }) => {
    // Seed has 210+ audit log entries, at least some should show
    const activitySection = page.getByText(/recent activity/i)
    await expect(activitySection).toBeVisible()

    // Activity entries should be present
    const entries = page.locator('[class*="divide"] > *').or(page.locator('ul li'))
    // At least one entry should show
    await expect(page.getByText(/candidate|application|status/i).first()).toBeVisible()
  })

  test('"View full audit log" link navigates to /audit', async ({ page }) => {
    const link = page.getByRole('link', { name: /view full audit log/i })
    await expect(link).toBeVisible()
    await link.click()
    await expect(page).toHaveURL(/\/audit/)
  })
})
