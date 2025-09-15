import { test, expect } from '@playwright/test'

test.describe('Enterprise Campaign Wizard - Step 4 (AI Prompt)', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to Step 4 page
    await page.goto('/campaign/enterprise/step-4')

    // Wait for the page to load
    await expect(page).toHaveTitle(/AI 프롬프트 입력 - Step 4/)
  })

  test('should display all required elements', async ({ page }) => {
    // Check page header
    await expect(page.getByRole('heading', { name: '기업 광고주 캠페인 생성' })).toBeVisible()

    // Check AI prompt input section
    await expect(page.getByRole('heading', { name: 'AI 프롬프트 입력' })).toBeVisible()
    await expect(page.getByText('AI가 당신의 광고 캠페인을 분석하고')).toBeVisible()

    // Check textarea
    const textarea = page.getByRole('textbox')
    await expect(textarea).toBeVisible()
    await expect(textarea).toHaveAttribute('placeholder', /예시: 회신제품 런칭/)

    // Check character counter
    await expect(page.getByText('0/500')).toBeVisible()

    // Check navigation buttons
    await expect(page.getByRole('button', { name: '이전' })).toBeVisible()
    await expect(page.getByRole('button', { name: '캠페인 생성' })).toBeVisible()

    // Check progress indicator
    await expect(page.getByText('4 / 4 단계')).toBeVisible()
  })

  test('should validate minimum character requirement', async ({ page }) => {
    const textarea = page.getByRole('textbox')
    const submitButton = page.getByRole('button', { name: '캠페인 생성' })

    // Initially submit button should be disabled
    await expect(submitButton).toBeDisabled()

    // Enter less than minimum characters (10)
    await textarea.fill('짧은 텍스트')

    // Should show error message
    await expect(page.getByText('최소 10자 이상 입력해주세요')).toBeVisible()
    await expect(submitButton).toBeDisabled()

    // Character counter should update
    await expect(page.getByText('5/500')).toBeVisible()
  })

  test('should validate maximum character requirement', async ({ page }) => {
    const textarea = page.getByRole('textbox')

    // Enter more than maximum characters (500)
    const longText = 'A'.repeat(501)
    await textarea.fill(longText)

    // Should show error message
    await expect(page.getByText('최대 500자까지 입력 가능합니다')).toBeVisible()

    // Character counter should show red
    await expect(page.getByText('501/500')).toBeVisible()
  })

  test('should enable submit button when valid input is provided', async ({ page }) => {
    const textarea = page.getByRole('textbox')
    const submitButton = page.getByRole('button', { name: '캠페인 생성' })

    // Enter valid input (between 10-500 characters)
    const validInput = '회신제품 런칭을 위한 20-30대 여성 타겟 광고 캠페인을 기획하고 있습니다.'
    await textarea.fill(validInput)

    // Should show success indicator
    await expect(page.getByText('프롬프트가 준비되었습니다')).toBeVisible()

    // Submit button should be enabled
    await expect(submitButton).toBeEnabled()

    // Character counter should be green
    const charCount = validInput.length
    await expect(page.getByText(`${charCount}/500`)).toBeVisible()
  })

  test('should show guidelines when help button is clicked', async ({ page }) => {
    // Click the help button (question mark icon)
    await page.getByRole('button').filter({ hasText: /도움말/ }).first().click()

    // Should show guidelines
    await expect(page.getByText('효과적인 프롬프트 작성 가이드:')).toBeVisible()
    await expect(page.getByText('광고 목적:')).toBeVisible()
    await expect(page.getByText('타겟 고객층:')).toBeVisible()
    await expect(page.getByText('선호 광고 위치:')).toBeVisible()
  })

  test('should handle campaign submission for unauthenticated users', async ({ page }) => {
    const textarea = page.getByRole('textbox')
    const submitButton = page.getByRole('button', { name: '캠페인 생성' })

    // Enter valid input
    const validInput = '회신제품 런칭을 위한 20-30대 여성 타겟 광고 캠페인을 기획하고 있습니다. 트렌디한 이미지로 강남역 등에 광고하고 싶습니다.'
    await textarea.fill(validInput)

    // Click submit button
    await submitButton.click()

    // Should show login required dialog
    await expect(page.getByText('로그인이 필요합니다')).toBeVisible()
    await expect(page.getByText('캠페인 생성을 완료하려면 로그인이 필요합니다.')).toBeVisible()

    // Should have login and cancel buttons
    await expect(page.getByRole('button', { name: '로그인하고 계속하기' })).toBeVisible()
    await expect(page.getByRole('button', { name: '나중에 하기' })).toBeVisible()
  })

  test('should handle login and proceed to AI processing', async ({ page }) => {
    const textarea = page.getByRole('textbox')
    const submitButton = page.getByRole('button', { name: '캠페인 생성' })

    // Enter valid input
    const validInput = '회신제품 런칭을 위한 20-30대 여성 타겟 광고 캠페인을 기획하고 있습니다.'
    await textarea.fill(validInput)

    // Click submit button
    await submitButton.click()

    // Click login button in dialog
    const loginButton = page.getByRole('button', { name: '로그인하고 계속하기' })
    await loginButton.click()

    // Should show AI processing dialog
    await expect(page.getByText('AI 분석 진행 중')).toBeVisible()
    await expect(page.getByText('입력하신 정보를 바탕으로 AI가')).toBeVisible()
    await expect(page.getByText('잠시만 기다려 주세요...')).toBeVisible()
  })

  test('should show warnings for suboptimal input', async ({ page }) => {
    const textarea = page.getByRole('textbox')

    // Enter input with excessive special characters
    await textarea.fill('!!!@@###$$$%%%^^^&&&***((()))')

    // Should show warning
    await expect(page.getByText('특수문자가 너무 많습니다')).toBeVisible()

    // Enter input with repeated characters
    await textarea.clear()
    await textarea.fill('aaaaaaaaaaaa 광고 캠페인입니다')

    // Should show warning
    await expect(page.getByText('동일한 문자가 연속으로 반복되고 있습니다')).toBeVisible()
  })

  test('should provide helpful tips for better prompts', async ({ page }) => {
    const textarea = page.getByRole('textbox')

    // Enter short but valid input
    await textarea.fill('광고 캠페인 기획 중입니다')

    // Should show improvement suggestion
    await expect(page.getByText('더 구체적인 설명을 추가하면 더 좋은 AI 결과를 얻을 수 있습니다')).toBeVisible()

    // Check for tips section
    await expect(page.getByText('구체적이고 상세한 정보를 제공할수록')).toBeVisible()
    await expect(page.getByText('최소 10자 이상, 최대 500자까지')).toBeVisible()
  })

  test('should maintain state during navigation', async ({ page }) => {
    const textarea = page.getByRole('textbox')

    // Enter some text
    const testInput = '테스트 캠페인 프롬프트입니다'
    await textarea.fill(testInput)

    // Navigate away and back (simulate by refreshing)
    await page.reload()

    // Text should be preserved (due to sessionStorage)
    const textareaAfterReload = page.getByRole('textbox')
    await expect(textareaAfterReload).toHaveValue(testInput)
  })

  test('should handle step progression correctly', async ({ page }) => {
    // Should be on step 4
    await expect(page.getByText('4 / 4 단계')).toBeVisible()

    // Previous button should be enabled (assuming previous steps are completed)
    const previousButton = page.getByRole('button', { name: '이전' })
    await expect(previousButton).toBeVisible()

    // Progress indicator should show step 4 as active
    await expect(page.getByText('AI 프롬프트')).toBeVisible()
  })
})