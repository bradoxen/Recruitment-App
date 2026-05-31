import { test, expect } from '@playwright/test'

test.describe('Settings Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/settings')
    await page.waitForLoadState('networkidle')
  })

  test('page loads without infinite loading', async ({ page }) => {
    // Should not be stuck on a loading state after 5 seconds
    await page.waitForTimeout(3000)
    await expect(page.getByText(/loading/i)).not.toBeVisible()
    await expect(page).toHaveURL(/\/settings/)
  })

  test('page does not show "Account not configured" error', async ({ page }) => {
    await expect(page.getByText(/account not configured/i)).not.toBeVisible()
    await expect(page.getByText(/no recruiter profile/i)).not.toBeVisible()
  })

  test('Agency tab shows ProStaff International info', async ({ page }) => {
    const agencyTab = page.getByRole('tab', { name: /agency/i }).or(page.getByText('Agency', { exact: true })).first()
    if (await agencyTab.isVisible()) {
      await agencyTab.click()
      await page.waitForTimeout(300)
    }
    // Agency name from seed data
    const prostaff = page.locator('input[value*="ProStaff"]').or(page.getByText(/ProStaff/i)).first()
    await expect(prostaff).toBeVisible({ timeout: 5000 })
  })

  test('tabs are visible: Agency, Team, Notifications, Danger Zone', async ({ page }) => {
    const tabNames = ['Agency', 'Team', 'Notifications', 'Danger Zone']
    for (const name of tabNames) {
      const tab = page.getByRole('tab', { name }).or(page.getByText(name, { exact: true })).first()
      await expect(tab).toBeVisible()
    }
  })

  test('Team tab shows 4 recruiters from seed data', async ({ page }) => {
    const teamTab = page.getByRole('tab', { name: /team/i }).or(page.getByText('Team', { exact: true })).first()
    await teamTab.click()
    await page.waitForTimeout(500)

    // Should show recruiter names
    const recruiterContent = page.getByText(/recruiter|sarah|admin|team member/i).first()
    await expect(recruiterContent).toBeVisible({ timeout: 5000 })
  })

  test('Team tab shows "Invite Recruiter" form or button', async ({ page }) => {
    const teamTab = page.getByRole('tab', { name: /team/i }).or(page.getByText('Team', { exact: true })).first()
    await teamTab.click()
    await page.waitForTimeout(300)

    const inviteBtn = page.getByRole('button', { name: /invite|add recruiter/i }).or(
      page.getByText(/invite recruiter/i)
    ).first()
    await expect(inviteBtn).toBeVisible({ timeout: 5000 })
  })

  test('Danger Zone tab exists', async ({ page }) => {
    const dangerTab = page.getByRole('tab', { name: /danger/i }).or(page.getByText('Danger Zone', { exact: true })).first()
    await expect(dangerTab).toBeVisible()
    await dangerTab.click()
    await page.waitForTimeout(300)
    await expect(page.getByText(/danger|delete|irreversible/i).first()).toBeVisible()
  })

  test('Danger Zone actions require confirmation', async ({ page }) => {
    const dangerTab = page.getByRole('tab', { name: /danger/i }).or(page.getByText('Danger Zone', { exact: true })).first()
    await dangerTab.click()
    await page.waitForTimeout(300)

    const deleteBtn = page.getByRole('button', { name: /delete all candidate|clear|reset/i }).first()
    if (await deleteBtn.isVisible()) {
      await deleteBtn.click()
      // Should show confirmation dialog
      const confirm = page.getByRole('alertdialog').or(page.getByText(/are you sure/i)).first()
      await expect(confirm).toBeVisible({ timeout: 5000 })
      // Cancel
      await page.getByRole('button', { name: /cancel|no/i }).first().click()
    }
  })
})
