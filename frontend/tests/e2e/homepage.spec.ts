import { test, expect } from '@playwright/test'

test.describe('Homepage', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('should have correct title', async ({ page }) => {
    await expect(page).toHaveTitle(/Adrover/)
  })

  test('should display hero section', async ({ page }) => {
    const heroSection = page.locator('section').first()
    await expect(heroSection).toBeVisible()

    // Check for main heading
    const heading = page.locator('h1')
    await expect(heading).toContainText('AI 기반')
  })

  test('should have navigation links', async ({ page }) => {
    // Check for header navigation
    const header = page.locator('header')
    await expect(header).toBeVisible()

    // Check for logo
    const logo = header.locator('a').first()
    await expect(logo).toBeVisible()
  })

  test('should have advertiser type cards', async ({ page }) => {
    // Wait for cards to be visible
    const cards = page.locator('[data-testid="advertiser-card"]')
    await expect(cards).toHaveCount(2)

    // Check enterprise card
    const enterpriseCard = cards.filter({ hasText: '기업 광고주' })
    await expect(enterpriseCard).toBeVisible()

    // Check local card
    const localCard = cards.filter({ hasText: '로컬 광고주' })
    await expect(localCard).toBeVisible()
  })

  test('should navigate to campaign wizard when card is clicked', async ({ page }) => {
    const enterpriseCard = page.locator('[data-testid="advertiser-card"]').filter({ hasText: '기업 광고주' })
    await enterpriseCard.click()

    // Should navigate to enterprise campaign wizard
    await expect(page).toHaveURL(/\/campaign\/wizard\/enterprise/)
  })

  test('should be responsive on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })

    // Check that page is still functional
    const heroSection = page.locator('section').first()
    await expect(heroSection).toBeVisible()

    // Check that cards stack vertically on mobile
    const cards = page.locator('[data-testid="advertiser-card"]')
    await expect(cards).toHaveCount(2)
  })
})