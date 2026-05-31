import { test as setup, expect } from '@playwright/test'
import path from 'path'

const AUTH_FILE = path.join(__dirname, '../playwright/.auth/user.json')

setup('authenticate as recruiter', async ({ page }) => {
  const email = process.env.TEST_EMAIL
  const password = process.env.TEST_PASSWORD

  if (!email || !password) {
    throw new Error(
      'TEST_EMAIL and TEST_PASSWORD must be set in .env.test\n' +
      'Copy .env.test.example to .env.test and fill in your credentials.'
    )
  }

  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()

  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()

  // Wait for redirect to dashboard after successful login
  await page.waitForURL('**/', { timeout: 15000 })
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15000 })

  // Confirm dashboard loaded
  await expect(page).not.toHaveURL(/\/login/)

  await page.context().storageState({ path: AUTH_FILE })
})
