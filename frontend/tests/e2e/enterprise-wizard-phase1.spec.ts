import { test, expect } from '@playwright/test'

test.describe('Enterprise Campaign Wizard - Phase 1', () => {
  test.beforeEach(async ({ page }) => {
    // 세션 스토리지 초기화
    await page.goto('/campaign/enterprise')
    await page.evaluate(() => {
      window.sessionStorage.clear()
    })
    await page.reload()
  })

  test('위자드 페이지가 올바르게 로드되어야 한다', async ({ page }) => {
    await page.goto('/campaign/enterprise')

    // 페이지 타이틀 확인
    await expect(page).toHaveTitle(/기업 캠페인 생성/)

    // 헤더 요소 확인
    await expect(page.locator('h1:has-text("기업 캠페인 생성")')).toBeVisible()

    // 진행도 표시 확인
    await expect(page.locator('text=전체 진행도')).toBeVisible()
    await expect(page.locator('text=0%')).toBeVisible()

    // 현재 단계 확인
    await expect(page.locator('text=현재 단계:')).toBeVisible()
    await expect(page.locator('text=광고 기간 및 예산')).toBeVisible()
  })

  test('Step Indicator가 올바르게 표시되어야 한다', async ({ page }) => {
    await page.goto('/campaign/enterprise')

    // 4개의 단계가 모두 표시되는지 확인
    await expect(page.locator('text=기간 및 예산')).toBeVisible()
    await expect(page.locator('text=위치 설정')).toBeVisible()
    await expect(page.locator('text=타겟 설정')).toBeVisible()
    await expect(page.locator('text=콘텐츠')).toBeVisible()

    // 첫 번째 단계가 활성화되어 있는지 확인
    const firstStepButton = page.locator('button:has-text("1")').first()
    await expect(firstStepButton).toHaveClass(/bg-blue-600/)

    // 나머지 단계는 비활성화 상태인지 확인
    const secondStepButton = page.locator('button:has-text("2")').first()
    await expect(secondStepButton).toHaveClass(/border-gray-200/)
  })

  test('Navigation 버튼이 올바르게 작동해야 한다', async ({ page }) => {
    await page.goto('/campaign/enterprise')

    // 이전 버튼이 비활성화되어 있는지 확인 (첫 단계)
    const prevButton = page.locator('button:has-text("이전")')
    await expect(prevButton).toBeDisabled()
    await expect(prevButton).toHaveCSS('background-color', 'rgb(241, 241, 245)') // #F1F1F5

    // 다음 버튼이 비활성화되어 있는지 확인 (단계 미완료)
    const nextButton = page.locator('button:has-text("다음")')
    await expect(nextButton).toBeDisabled()
    await expect(nextButton).toHaveCSS('background-color', 'rgb(241, 241, 245)') // #F1F1F5

    // 단계 표시 확인
    await expect(page.locator('text=1 / 4 단계')).toBeVisible()

    // 안내 메시지 확인
    await expect(page.locator('text=현재 단계를 완료하면 다음 단계로 진행할 수 있습니다')).toBeVisible()
  })

  test('완료된 단계 클릭 시 해당 단계로 이동해야 한다', async ({ page }) => {
    await page.goto('/campaign/enterprise')

    // 먼저 스토어 상태를 조작하여 일부 단계를 완료 상태로 만듦
    await page.evaluate(() => {
      const storeState = {
        state: {
          currentStep: 3,
          completedSteps: [true, true, false, false],
          adRange: {
            startDate: new Date('2024-01-01'),
            endDate: new Date('2024-01-31'),
            budget: 50000000
          },
          locationSelection: {
            targetType: 'nationwide',
            locations: []
          }
        },
        version: 0
      }
      window.sessionStorage.setItem('enterprise-campaign-wizard', JSON.stringify(storeState))
    })

    await page.reload()

    // 3단계에 있는지 확인
    await expect(page.locator('text=3 / 4 단계')).toBeVisible()

    // 첫 번째 단계 클릭
    await page.locator('button:has-text("1")').first().click()

    // 1단계로 이동했는지 확인
    await expect(page.locator('text=1 / 4 단계')).toBeVisible()
  })

  test('SessionStorage에 상태가 저장되고 복원되어야 한다', async ({ page }) => {
    await page.goto('/campaign/enterprise')

    // 스토어 상태 설정
    await page.evaluate(() => {
      const storeState = {
        state: {
          currentStep: 2,
          completedSteps: [true, false, false, false],
          adRange: {
            startDate: new Date('2024-01-01'),
            endDate: new Date('2024-01-31'),
            budget: 30000000
          }
        },
        version: 0
      }
      window.sessionStorage.setItem('enterprise-campaign-wizard', JSON.stringify(storeState))
    })

    // 페이지 새로고침
    await page.reload()

    // 상태가 복원되었는지 확인
    await expect(page.locator('text=2 / 4 단계')).toBeVisible()

    // 이전 버튼이 활성화되어 있는지 확인
    const prevButton = page.locator('button:has-text("이전")')
    await expect(prevButton).toBeEnabled()
    await expect(prevButton).toHaveCSS('background-color', 'rgb(17, 17, 17)') // #111111
  })

  test('버튼 색상이 올바르게 적용되어야 한다', async ({ page }) => {
    await page.goto('/campaign/enterprise')

    // 비활성 버튼 색상 확인
    const disabledNextButton = page.locator('button:has-text("다음")')
    await expect(disabledNextButton).toHaveCSS('background-color', 'rgb(241, 241, 245)') // #F1F1F5
    await expect(disabledNextButton).toHaveClass(/text-gray-400/)

    // 활성 버튼을 만들기 위해 상태 조작
    await page.evaluate(() => {
      const storeState = {
        state: {
          currentStep: 2,
          completedSteps: [true, true, false, false],
          adRange: {
            startDate: new Date('2024-01-01'),
            endDate: new Date('2024-01-31'),
            budget: 50000000
          },
          locationSelection: {
            targetType: 'nationwide',
            locations: []
          }
        },
        version: 0
      }
      window.sessionStorage.setItem('enterprise-campaign-wizard', JSON.stringify(storeState))
    })

    await page.reload()

    // 활성 버튼 색상 확인
    const enabledNextButton = page.locator('button:has-text("다음")')
    await expect(enabledNextButton).toBeEnabled()
    await expect(enabledNextButton).toHaveCSS('background-color', 'rgb(17, 17, 17)') // #111111
    await expect(enabledNextButton).toHaveClass(/text-white/)
  })

  test('마지막 단계에서 "캠페인 생성" 버튼이 표시되어야 한다', async ({ page }) => {
    await page.goto('/campaign/enterprise')

    // 4단계로 이동
    await page.evaluate(() => {
      const storeState = {
        state: {
          currentStep: 4,
          completedSteps: [true, true, true, true],
          adRange: {
            startDate: new Date('2024-01-01'),
            endDate: new Date('2024-01-31'),
            budget: 50000000
          },
          locationSelection: {
            targetType: 'nationwide',
            locations: []
          },
          targetAudience: {
            ageRange: { min: 25, max: 45 },
            genders: ['male', 'female'],
            interests: ['technology']
          },
          campaignContent: {
            title: '테스트 캠페인',
            description: '이것은 테스트입니다.',
            media: []
          }
        },
        version: 0
      }
      window.sessionStorage.setItem('enterprise-campaign-wizard', JSON.stringify(storeState))
    })

    await page.reload()

    // "캠페인 생성" 버튼 확인
    await expect(page.locator('button:has-text("캠페인 생성")')).toBeVisible()
    await expect(page.locator('button:has-text("캠페인 생성")')).toBeEnabled()

    // "다음" 버튼이 없는지 확인
    await expect(page.locator('button:has-text("다음")')).not.toBeVisible()
  })

  test('진행도가 올바르게 계산되어야 한다', async ({ page }) => {
    await page.goto('/campaign/enterprise')

    // 0% 진행도
    await expect(page.locator('text=0%')).toBeVisible()

    // 25% 진행도 (1단계 완료)
    await page.evaluate(() => {
      const storeState = {
        state: {
          currentStep: 2,
          completedSteps: [true, false, false, false]
        },
        version: 0
      }
      window.sessionStorage.setItem('enterprise-campaign-wizard', JSON.stringify(storeState))
    })
    await page.reload()
    await expect(page.locator('text=25%')).toBeVisible()

    // 100% 진행도 (모든 단계 완료)
    await page.evaluate(() => {
      const storeState = {
        state: {
          currentStep: 4,
          completedSteps: [true, true, true, true]
        },
        version: 0
      }
      window.sessionStorage.setItem('enterprise-campaign-wizard', JSON.stringify(storeState))
    })
    await page.reload()
    await expect(page.locator('text=100%')).toBeVisible()
  })

  test('반응형 디자인이 올바르게 작동해야 한다', async ({ page }) => {
    // 모바일 뷰포트
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/campaign/enterprise')

    // 모바일에서도 주요 요소가 표시되는지 확인
    await expect(page.locator('h1:has-text("기업 캠페인 생성")')).toBeVisible()
    await expect(page.locator('text=1 / 4 단계')).toBeVisible()

    // 데스크톱 뷰포트
    await page.setViewportSize({ width: 1920, height: 1080 })

    // 데스크톱에서 모든 요소가 표시되는지 확인
    await expect(page.locator('text=광고 기간과 예산을 설정하세요')).toBeVisible()
  })
})