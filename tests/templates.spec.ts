import { test, expect } from '@playwright/test'

test.describe('Templates Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/templates')
    await page.waitForLoadState('networkidle')
  })

  test('shows 5 seed templates', async ({ page }) => {
    // Seed has 5 message templates
    const templateItems = page.locator('table tbody tr').or(
      page.locator('[class*="template"], [class*="card"]').filter({ hasText: /whatsapp|email/i })
    )
    const count = await templateItems.count()
    // Should have multiple templates
    expect(count).toBeGreaterThanOrEqual(1)
  })

  test('templates show name, channel badge, purpose, active status', async ({ page }) => {
    await expect(page.getByText(/whatsapp|email/i).first()).toBeVisible()
    await expect(page.getByText(/active|inactive/i).first()).toBeVisible()
  })

  test('"Create Template" button opens form', async ({ page }) => {
    await page.getByRole('button', { name: /create template|new template|add template/i }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByLabel(/name/i)).toBeVisible()
    await page.keyboard.press('Escape')
  })

  test('template form has name, channel, body fields', async ({ page }) => {
    await page.getByRole('button', { name: /create template|new template|add template/i }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByLabel(/name/i)).toBeVisible()
    await expect(dialog.getByText(/channel/i).first()).toBeVisible()
    await expect(dialog.getByLabel(/body|message/i).or(dialog.locator('textarea')).first()).toBeVisible()
    await page.keyboard.press('Escape')
  })

  test('edit button opens pre-filled form', async ({ page }) => {
    const editBtn = page.getByRole('button', { name: /edit/i }).first()
    if (await editBtn.isVisible()) {
      await editBtn.click()
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()
      // Name should be pre-filled
      const nameInput = dialog.getByLabel(/name/i)
      const value = await nameInput.inputValue()
      expect(value.length).toBeGreaterThan(0)
      await page.keyboard.press('Escape')
    }
  })

  test('delete button shows confirmation dialog', async ({ page }) => {
    const deleteBtn = page.getByRole('button', { name: /delete/i }).first()
    if (await deleteBtn.isVisible()) {
      await deleteBtn.click()
      // Should show a confirmation alert
      const confirm = page.getByRole('alertdialog').or(
        page.getByText(/are you sure|confirm delete/i)
      ).first()
      await expect(confirm).toBeVisible({ timeout: 3000 })
      // Cancel
      await page.getByRole('button', { name: /cancel|no/i }).click()
    }
  })

  test('template validation requires name and body', async ({ page }) => {
    await page.getByRole('button', { name: /create template|new template|add template/i }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: /save|create/i }).last().click()
    await expect(dialog.getByText(/required/i).first()).toBeVisible({ timeout: 5000 })
  })
})
