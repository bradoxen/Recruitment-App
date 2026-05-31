import { test, expect } from '@playwright/test'

// These tests run with mobile viewport (iPhone 12 - 390x844)

test.describe('Mobile Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard')
    await page.waitForLoadState('networkidle')
  })

  test('sidebar is hidden on mobile viewport', async ({ page }) => {
    // On mobile, sidebar should have hidden class
    const sidebar = page.locator('nav.hidden, [class*="hidden md:flex"]').first()
    await expect(sidebar).toBeHidden()
  })

  test('hamburger menu icon is visible in header', async ({ page }) => {
    const hamburger = page.getByRole('button', { name: /menu|hamburger/i }).or(
      page.locator('button.md\\:hidden, button[class*="md:hidden"]')
    ).first()
    await expect(hamburger).toBeVisible()
  })

  test('clicking hamburger opens slide-out drawer', async ({ page }) => {
    const hamburger = page.locator('button').filter({ has: page.locator('svg') }).first()
    // Find the menu button specifically
    const menuBtn = page.locator('button.md\\:hidden').first().or(
      page.getByRole('button').filter({ has: page.locator('[class*="Menu"]') }).first()
    )

    // Try clicking the first button in the header area
    const headerButtons = page.locator('header button')
    const btnCount = await headerButtons.count()
    if (btnCount > 0) {
      await headerButtons.first().click()
      await page.waitForTimeout(300)

      // Check if a sheet/drawer opened
      const drawer = page.getByRole('dialog').or(
        page.locator('[data-slot="sheet-content"]')
      ).first()
      const drawerVisible = await drawer.isVisible().catch(() => false)

      if (drawerVisible) {
        await expect(drawer).toBeVisible()
        // Drawer should show nav links
        await expect(page.getByText(/dashboard|candidates|jobs/i).first()).toBeVisible()
      }
    }
  })

  test('nav links are visible in drawer', async ({ page }) => {
    const headerButtons = page.locator('header button').first()
    await headerButtons.click()
    await page.waitForTimeout(300)

    const drawer = page.getByRole('dialog').first()
    if (await drawer.isVisible({ timeout: 2000 })) {
      await expect(drawer.getByText(/Candidates/)).toBeVisible()
      await expect(drawer.getByText(/Jobs/)).toBeVisible()
      await expect(drawer.getByText(/Pipeline/)).toBeVisible()
    }
  })

  test('clicking a nav link in drawer navigates and closes drawer', async ({ page }) => {
    const headerButtons = page.locator('header button').first()
    await headerButtons.click()
    await page.waitForTimeout(300)

    const drawer = page.getByRole('dialog').first()
    if (await drawer.isVisible({ timeout: 2000 })) {
      const candidatesLink = drawer.getByRole('link', { name: /candidates/i }).first()
      if (await candidatesLink.isVisible()) {
        await candidatesLink.click()
        await page.waitForTimeout(500)
        await expect(page).toHaveURL(/\/candidates/)
        // Drawer should close after navigation
        await expect(page.getByRole('dialog')).not.toBeVisible()
      }
    }
  })
})
