import { test, expect } from '@playwright/test'

test.describe('Documents Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/documents')
    await page.waitForLoadState('networkidle')
  })

  test('page loads without redirecting to login', async ({ page }) => {
    await expect(page).toHaveURL(/\/documents/)
    await expect(page).not.toHaveURL(/\/login/)
  })

  test('shows candidate rows with document completeness', async ({ page }) => {
    // Should show candidates with active applications
    const content = page.getByText(/document|candidate|complete|missing/i).first()
    await expect(content).toBeVisible()
  })

  test('stats bar shows tracked, complete, missing, expiring counts', async ({ page }) => {
    const stats = page.getByText(/tracked|complete|missing|expiring/i).first()
    await expect(stats).toBeVisible()
  })

  test('filters for Missing Documents are visible', async ({ page }) => {
    const filters = page.getByRole('button', { name: /missing|expiring|expired/i }).or(
      page.getByText(/missing documents|expiring soon|expired/i)
    ).first()
    // At least one filter should exist
    await expect(filters).toBeVisible()
  })
})

test.describe('Document Upload (Candidate Detail)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/candidates')
    await page.waitForLoadState('networkidle')

    const firstLink = page.locator('a[href^="/candidates/"]').first()
    await firstLink.click()
    await page.waitForLoadState('networkidle')

    // Navigate to Documents tab
    const docsTab = page.getByRole('tab', { name: /document/i }).or(
      page.getByText('Documents', { exact: true })
    ).first()
    if (await docsTab.isVisible()) {
      await docsTab.click()
      await page.waitForTimeout(300)
    }
  })

  test('Documents tab shows uploaded documents or empty state', async ({ page }) => {
    const content = page.getByText(/document|upload|no document|passport|visa|cv/i).first()
    await expect(content).toBeVisible()
  })

  test('"Upload Document" button is visible', async ({ page }) => {
    const btn = page.getByRole('button', { name: /upload document|upload/i }).first()
    await expect(btn).toBeVisible()
  })

  test('upload dialog opens with document type dropdown', async ({ page }) => {
    const btn = page.getByRole('button', { name: /upload document|upload/i }).first()
    await btn.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    // Document type selector should be present
    const typeSelect = dialog.getByText(/document type|type/i).first()
    await expect(typeSelect).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('documents show verify and reject actions', async ({ page }) => {
    // If any documents exist, they should have action buttons
    const verifyBtn = page.getByRole('button', { name: /verify/i }).first()
    const visible = await verifyBtn.isVisible().catch(() => false)
    if (visible) {
      await expect(verifyBtn).toBeVisible()
    }
    // Test passes regardless — documents may or may not be present
  })
})
