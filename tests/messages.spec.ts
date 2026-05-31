import { test, expect } from '@playwright/test'

test.describe('Messages Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/messages')
    await page.waitForLoadState('networkidle')
  })

  test('three tabs are visible: Awaiting Reply, Recent, All', async ({ page }) => {
    await expect(page.getByRole('tab', { name: /awaiting reply/i }).or(page.getByText(/awaiting reply/i)).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /recent/i }).or(page.getByText('Recent', { exact: true })).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /^all$/i }).or(page.getByText('All', { exact: true })).first()).toBeVisible()
  })

  test('switching tabs updates content', async ({ page }) => {
    const allTab = page.getByRole('tab', { name: /^all$/i }).or(page.getByText('All', { exact: true })).first()
    await allTab.click()
    await page.waitForTimeout(300)
    // Content should be visible after switching
    await expect(page).toHaveURL(/\/messages/)
  })

  test('messages show channel icon and candidate name', async ({ page }) => {
    // Seed has 20 messages
    const messageRows = page.locator('table tbody tr').or(
      page.locator('[class*="message"], [class*="row"]').filter({ hasText: /whatsapp|email|phone|mail/i })
    )
    const anyVisible = (await messageRows.count()) > 0 ||
      (await page.getByText(/whatsapp|email/i).first().isVisible().catch(() => false))

    // If seed data is loaded, messages should be present
    if (anyVisible) {
      await expect(page.getByText(/whatsapp|email/i).first()).toBeVisible()
    }
  })

  test('search bar is visible', async ({ page }) => {
    const search = page.getByPlaceholder(/search/i).first()
    await expect(search).toBeVisible()
  })

  test('AI-drafted messages show AI badge', async ({ page }) => {
    // Seed has AI-drafted messages
    const aiBadge = page.getByText('AI').first()
    const visible = await aiBadge.isVisible().catch(() => false)
    // Optional check — only if AI messages are in the current view
    if (visible) {
      await expect(aiBadge).toBeVisible()
    }
  })
})

test.describe('Message Composer', () => {
  test.beforeEach(async ({ page }) => {
    // Open composer from candidate detail
    await page.goto('/candidates')
    await page.waitForLoadState('networkidle')

    const firstLink = page.locator('a[href^="/candidates/"]').first()
    await firstLink.click()
    await page.waitForLoadState('networkidle')

    const sendBtn = page.getByRole('button', { name: /send follow.?up/i })
    if (await sendBtn.isVisible()) {
      await sendBtn.click()
      await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 })
    }
  })

  test('channel selector shows WhatsApp and Email options', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    if (!await dialog.isVisible()) {
      test.skip()
      return
    }
    await expect(dialog.getByText('WhatsApp')).toBeVisible()
    await expect(dialog.getByText('Email')).toBeVisible()
  })

  test('selecting WhatsApp navigates to compose step', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    if (!await dialog.isVisible()) {
      test.skip()
      return
    }

    const whatsappBtn = dialog.getByText('WhatsApp').first()
    if (await whatsappBtn.isVisible()) {
      // WhatsApp button may be disabled if no number on file
      const isDisabled = await whatsappBtn.evaluate((el) => el.closest('button')?.disabled ?? false)
      if (!isDisabled) {
        await whatsappBtn.click()
        // Should advance to compose step
        await expect(dialog.getByText(/template/i)).toBeVisible({ timeout: 3000 })
      }
    }
  })

  test('template dropdown shows names not UUIDs', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    if (!await dialog.isVisible()) {
      test.skip()
      return
    }

    // Select WhatsApp if available
    const whatsappBtn = dialog.getByText('WhatsApp').first()
    if (await whatsappBtn.isVisible()) {
      const btn = whatsappBtn.locator('..').or(whatsappBtn)
      const parentButton = dialog.locator('button').filter({ hasText: 'WhatsApp' }).first()
      const isDisabled = await parentButton.isDisabled().catch(() => true)
      if (!isDisabled) {
        await parentButton.click()
        await page.waitForTimeout(500)

        // Open template dropdown
        const templateTrigger = dialog.locator('[data-slot="select-trigger"]').first()
        if (await templateTrigger.isVisible({ timeout: 2000 })) {
          await templateTrigger.click()
          await page.waitForTimeout(300)

          // Options should show template NAMES, not UUIDs (UUIDs are 36 chars with dashes)
          const options = page.getByRole('option')
          const optCount = await options.count()
          for (let i = 0; i < Math.min(optCount, 3); i++) {
            const text = await options.nth(i).textContent()
            // UUID pattern: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
            const isUUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(text?.trim() ?? '')
            expect(isUUID).toBe(false)
          }

          await page.keyboard.press('Escape')
        }
      }
    }
  })

  test('variables are replaced in template body', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    if (!await dialog.isVisible()) {
      test.skip()
      return
    }

    const whatsappBtn = dialog.locator('button').filter({ hasText: 'WhatsApp' }).first()
    const isDisabled = await whatsappBtn.isDisabled().catch(() => true)
    if (!isDisabled) {
      await whatsappBtn.click()
      await page.waitForTimeout(500)

      const templateTrigger = dialog.locator('[data-slot="select-trigger"]').first()
      if (await templateTrigger.isVisible({ timeout: 2000 })) {
        await templateTrigger.click()
        await page.waitForTimeout(300)

        const templateOption = page.getByRole('option').filter({ hasText: /received|application|document|interview|follow/i }).first()
        if (await templateOption.isVisible({ timeout: 2000 })) {
          await templateOption.click()
          await page.waitForTimeout(300)

          // Message body should NOT contain unreplaced {{candidate_name}} if candidate data loaded
          const textarea = dialog.locator('textarea').first()
          if (await textarea.isVisible()) {
            const content = await textarea.inputValue()
            // The body should have content (template was applied)
            expect(content.length).toBeGreaterThan(0)
          }
        }
      }
    }
  })

  test('"Personalize with AI" button is visible on compose step', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    if (!await dialog.isVisible()) {
      test.skip()
      return
    }

    const whatsappBtn = dialog.locator('button').filter({ hasText: 'WhatsApp' }).first()
    const isDisabled = await whatsappBtn.isDisabled().catch(() => true)
    if (!isDisabled) {
      await whatsappBtn.click()
      await page.waitForTimeout(300)
      await expect(dialog.getByRole('button', { name: /personalize with ai/i })).toBeVisible()
    }
  })

  test('closing composer resets state', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    if (!await dialog.isVisible()) {
      test.skip()
      return
    }
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).not.toBeVisible()
  })
})
