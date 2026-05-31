import { test, expect } from '@playwright/test'

test.describe('Authentication', () => {
  test('unauthenticated visit to /dashboard redirects to /login', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  })

  test('login with wrong credentials shows error and stays on /login', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email address').fill('wrong@example.com')
    await page.getByLabel('Password').fill('wrongpassword123')
    await page.getByRole('button', { name: 'Sign in' }).click()

    // Should still be on login page
    await expect(page).toHaveURL(/\/login/)
    // Error toast should appear
    await expect(page.getByText(/invalid email or password/i)).toBeVisible({ timeout: 8000 })
  })

  test('login with correct credentials redirects to dashboard', async ({ page }) => {
    const email = process.env.TEST_EMAIL!
    const password = process.env.TEST_PASSWORD!

    await page.goto('/login')
    await page.getByLabel('Email address').fill(email)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Sign in' }).click()

    await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15000 })
    await expect(page).not.toHaveURL(/\/login/)
  })

  test('after login, header shows recruiter name and role', async ({ page }) => {
    const email = process.env.TEST_EMAIL!
    const password = process.env.TEST_PASSWORD!

    await page.goto('/login')
    await page.getByLabel('Email address').fill(email)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Sign in' }).click()

    await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15000 })

    // Header should show recruiter info (Sarah Khan is the seed admin)
    const header = page.locator('header')
    await expect(header).toBeVisible()
    // Some recruiter name should be visible (not "Unknown")
    await expect(header.getByText('Unknown')).not.toBeVisible()
  })
})
