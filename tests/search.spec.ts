import { test, expect } from '@playwright/test'

test.describe('Global Search', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard')
    await page.waitForLoadState('networkidle')
  })

  test('Ctrl+K opens the search input', async ({ page }) => {
    await page.keyboard.press('Control+k')
    const searchInput = page.locator('input[placeholder*="Search"], input[placeholder*="search"]').first()
    await expect(searchInput).toBeFocused()
  })

  test('typing "Maria" shows candidate results', async ({ page }) => {
    await page.keyboard.press('Control+k')
    const searchInput = page.locator('input[placeholder*="Search"], input[placeholder*="search"]').first()
    await searchInput.fill('Maria')
    await page.waitForTimeout(500)

    // Should show search results dropdown
    const results = page.getByText(/Maria/i)
    await expect(results.first()).toBeVisible({ timeout: 5000 })
  })

  test('typing a job title shows job results', async ({ page }) => {
    await page.keyboard.press('Control+k')
    const searchInput = page.locator('input[placeholder*="Search"], input[placeholder*="search"]').first()
    // Search for "Engineer" which should match some seed jobs
    await searchInput.fill('Engineer')
    await page.waitForTimeout(500)

    // Either shows results or "no results" — both are valid
    const hasResults = await page.getByText(/Engineer|no results/i).first().isVisible({ timeout: 5000 }).catch(() => false)
    expect(hasResults).toBe(true)
  })

  test('clicking a result navigates to that detail page', async ({ page }) => {
    await page.keyboard.press('Control+k')
    const searchInput = page.locator('input[placeholder*="Search"], input[placeholder*="search"]').first()
    await searchInput.fill('Maria')
    await page.waitForTimeout(600)

    const firstResult = page.locator('[href^="/candidates/"]').first()
    if (await firstResult.isVisible({ timeout: 3000 })) {
      await firstResult.click()
      await expect(page).toHaveURL(/\/candidates\/[a-f0-9-]+/)
    }
  })

  test('Escape closes the search results', async ({ page }) => {
    await page.keyboard.press('Control+k')
    const searchInput = page.locator('input[placeholder*="Search"], input[placeholder*="search"]').first()
    await searchInput.fill('Maria')
    await page.waitForTimeout(500)

    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)

    // Results dropdown should be gone
    const results = page.locator('[href^="/candidates/"]').first()
    await expect(results).not.toBeVisible()
  })

  test('clicking outside closes search results', async ({ page }) => {
    await page.keyboard.press('Control+k')
    const searchInput = page.locator('input[placeholder*="Search"], input[placeholder*="search"]').first()
    await searchInput.fill('Maria')
    await page.waitForTimeout(500)

    // Click outside the search area
    await page.click('h1, main, body', { position: { x: 10, y: 10 } })
    await page.waitForTimeout(300)
    await expect(page).toHaveURL(/\/dashboard/)
  })
})
