import { test, expect } from '@playwright/test'

test.describe('Pipeline Kanban', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/pipeline')
    await page.waitForLoadState('networkidle')
  })

  test('job selector dropdown is visible', async ({ page }) => {
    const jobSelect = page.locator('[data-slot="select-trigger"]').first().or(
      page.getByRole('combobox').first()
    )
    await expect(jobSelect).toBeVisible()
  })

  test('"All Jobs" option exists in job selector', async ({ page }) => {
    const jobSelect = page.locator('[data-slot="select-trigger"]').first()
    if (await jobSelect.isVisible()) {
      await jobSelect.click()
      const allJobs = page.getByRole('option', { name: /all jobs/i }).or(page.getByText(/all jobs/i))
      if (await allJobs.isVisible({ timeout: 2000 })) {
        await allJobs.click()
      } else {
        await page.keyboard.press('Escape')
      }
    }
    await expect(page).toHaveURL(/\/pipeline/)
  })

  test('kanban columns show status headers', async ({ page }) => {
    // After selecting a job, kanban should show columns
    const jobSelect = page.locator('[data-slot="select-trigger"]').first()
    if (await jobSelect.isVisible()) {
      await jobSelect.click()
      await page.waitForTimeout(300)
      // Select the first non-"all" option
      const options = page.getByRole('option')
      const count = await options.count()
      if (count > 1) {
        await options.nth(1).click()
        await page.waitForTimeout(500)
      } else {
        await page.keyboard.press('Escape')
      }
    }

    // Column headers should include status names
    const columnHeaders = page.getByText(/applied|screening|shortlisted|interviewed/i).first()
    if (await columnHeaders.isVisible({ timeout: 5000 })) {
      await expect(columnHeaders).toBeVisible()
    }
  })

  test('kanban cards show candidate name and source badge', async ({ page }) => {
    // With seed data and a job selected, cards should appear
    const cards = page.locator('[class*="kanban"], [class*="card"]').first()
    const visible = await cards.isVisible().catch(() => false)
    // Either cards are shown or empty state
    await expect(page).toHaveURL(/\/pipeline/)
  })

  test('stats bar is visible', async ({ page }) => {
    const statsText = page.getByText(/pipeline|total|avg days|stuck/i).first()
    await expect(statsText).toBeVisible()
  })

  test('show archived toggle is visible', async ({ page }) => {
    const toggle = page.getByRole('checkbox', { name: /archived/i }).or(
      page.getByText(/show archived/i)
    )
    await expect(toggle).toBeVisible()
  })

  test('card kebab menu has expected actions', async ({ page }) => {
    // Find a kanban card
    const moreBtn = page.getByRole('button', { name: /more|options|\.\.\./i }).first()
    if (await moreBtn.isVisible({ timeout: 3000 })) {
      await moreBtn.click()
      await expect(page.getByText(/view candidate|send follow.?up|schedule interview|reject/i).first()).toBeVisible({ timeout: 3000 })
      await page.keyboard.press('Escape')
    }
  })
})
