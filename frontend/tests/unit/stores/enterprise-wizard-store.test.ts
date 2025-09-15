import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'

// Mock sessionStorage
const mockStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
  length: 0,
  key: vi.fn()
}

Object.defineProperty(window, 'sessionStorage', {
  value: mockStorage,
  writable: true
})

describe('Enterprise Campaign Wizard Store', () => {
  beforeEach(() => {
    // Reset store state before each test
    mockStorage.clear()
    mockStorage.getItem.mockReturnValue(null)
    useEnterpriseCampaignWizardStore.setState({
      currentStep: 1,
      completedSteps: [false, false, false, false],
      adRange: {
        startDate: null,
        endDate: null,
        budget: null
      },
      locationSelection: {
        targetType: 'nationwide',
        locations: []
      },
      targetAudience: {
        ageRange: { min: 18, max: 65 },
        genders: [],
        interests: []
      },
      campaignContent: {
        title: '',
        description: '',
        media: []
      }
    })
  })

  describe('초기 상태', () => {
    it('초기 상태가 올바르게 설정되어야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      expect(result.current.currentStep).toBe(1)
      expect(result.current.completedSteps).toEqual([false, false, false, false])
      expect(result.current.adRange.budget).toBeNull()
      expect(result.current.locationSelection.targetType).toBe('nationwide')
    })
  })

  describe('단계 네비게이션', () => {
    it('다음 단계로 이동할 수 있어야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      // 먼저 첫 단계를 완료 상태로 만들어야 함
      act(() => {
        const tomorrow = new Date()
        tomorrow.setDate(tomorrow.getDate() + 1)
        const nextWeek = new Date()
        nextWeek.setDate(nextWeek.getDate() + 7)

        result.current.updateAdRange({
          startDate: tomorrow,
          endDate: nextWeek,
          budget: 50000000
        })
      })

      act(() => {
        result.current.goToNextStep()
      })

      expect(result.current.currentStep).toBe(2)
    })

    it('이전 단계로 이동할 수 있어야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      // 먼저 2단계로 이동
      act(() => {
        result.current.setCurrentStep(2)
      })

      act(() => {
        result.current.goToPreviousStep()
      })

      expect(result.current.currentStep).toBe(1)
    })

    it('첫 단계에서 이전으로 이동하면 1단계에 머물러야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      act(() => {
        result.current.goToPreviousStep()
      })

      expect(result.current.currentStep).toBe(1)
    })

    it('마지막 단계에서 다음으로 이동하면 4단계에 머물러야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      act(() => {
        result.current.setCurrentStep(4)
        result.current.goToNextStep()
      })

      expect(result.current.currentStep).toBe(4)
    })
  })

  describe('Step 1: 광고 기간 및 예산 검증', () => {
    it('유효한 데이터로 Step 1을 완료할 수 있어야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const nextWeek = new Date()
      nextWeek.setDate(nextWeek.getDate() + 7)

      act(() => {
        result.current.updateAdRange({
          startDate: tomorrow,
          endDate: nextWeek,
          budget: 50000000 // 5천만원
        })
      })

      const validation = result.current.validateAdRange()
      expect(validation.isValid).toBe(true)
      expect(result.current.completedSteps[0]).toBe(true)
    })

    it('시작일이 종료일보다 늦으면 검증에 실패해야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)

      act(() => {
        result.current.updateAdRange({
          startDate: tomorrow,
          endDate: yesterday,
          budget: 50000000
        })
      })

      const validation = result.current.validateAdRange()
      expect(validation.isValid).toBe(false)
      expect(validation.errors).toContain('시작일이 종료일보다 늦을 수 없습니다')
    })

    it('예산이 최소값(1천만원) 미만이면 검증에 실패해야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const nextWeek = new Date()
      nextWeek.setDate(nextWeek.getDate() + 7)

      act(() => {
        result.current.updateAdRange({
          startDate: tomorrow,
          endDate: nextWeek,
          budget: 5000000 // 5백만원 (최소값 미만)
        })
      })

      const validation = result.current.validateAdRange()
      expect(validation.isValid).toBe(false)
      expect(validation.errors).toContain('최소 예산은 1천만원입니다')
    })
  })

  describe('Step 2: 위치 선택 검증', () => {
    it('전국 타겟팅을 선택할 수 있어야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      act(() => {
        result.current.updateLocationSelection({
          targetType: 'nationwide',
          locations: []
        })
      })

      const validation = result.current.validateLocationSelection()
      expect(validation.isValid).toBe(true)
      expect(result.current.completedSteps[1]).toBe(true)
    })

    it('특정 지역을 선택할 수 있어야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      act(() => {
        result.current.updateLocationSelection({
          targetType: 'specific',
          locations: [
            { id: '1', name: '서울', coordinates: { lat: 37.5665, lng: 126.9780 } },
            { id: '2', name: '부산', coordinates: { lat: 35.1796, lng: 129.0756 } }
          ]
        })
      })

      const validation = result.current.validateLocationSelection()
      expect(validation.isValid).toBe(true)
      expect(result.current.completedSteps[1]).toBe(true)
    })

    it('특정 지역 선택 시 지역이 없으면 검증에 실패해야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      act(() => {
        result.current.updateLocationSelection({
          targetType: 'specific',
          locations: []
        })
      })

      const validation = result.current.validateLocationSelection()
      expect(validation.isValid).toBe(false)
      expect(validation.errors).toContain('최소 하나 이상의 지역을 선택해주세요')
    })
  })

  describe('전체 위자드 완료 상태', () => {
    it('모든 단계가 완료되면 위자드가 완료 상태가 되어야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      // Step 1 완료
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const nextWeek = new Date()
      nextWeek.setDate(nextWeek.getDate() + 7)

      act(() => {
        result.current.updateAdRange({
          startDate: tomorrow,
          endDate: nextWeek,
          budget: 50000000
        })
      })

      // Step 2 완료
      act(() => {
        result.current.updateLocationSelection({
          targetType: 'nationwide',
          locations: []
        })
      })

      // Step 3 완료
      act(() => {
        result.current.updateTargetAudience({
          ageRange: { min: 25, max: 45 },
          genders: ['male', 'female'],
          interests: ['technology', 'sports']
        })
      })

      // Step 4 완료
      act(() => {
        result.current.updateCampaignContent({
          title: '테스트 캠페인',
          description: '이것은 테스트 캠페인입니다.',
          media: []
        })
      })

      expect(result.current.isWizardCompleted()).toBe(true)
      expect(result.current.getCampaignCompletion()).toBe(100)
    })
  })

  describe('상태 초기화', () => {
    it('전체 상태를 초기화할 수 있어야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      // 먼저 일부 데이터 설정
      act(() => {
        result.current.setCurrentStep(3)
        result.current.updateAdRange({ budget: 50000000 })
      })

      // 초기화
      act(() => {
        result.current.reset()
      })

      expect(result.current.currentStep).toBe(1)
      expect(result.current.adRange.budget).toBeNull()
      expect(result.current.completedSteps).toEqual([false, false, false, false])
    })
  })

  describe('SessionStorage 연동', () => {
    it('상태 변경 시 sessionStorage에 저장되어야 한다', () => {
      const { result } = renderHook(() => useEnterpriseCampaignWizardStore())

      act(() => {
        result.current.updateAdRange({ budget: 30000000 })
      })

      // sessionStorage.setItem이 호출되었는지 확인
      expect(mockStorage.setItem).toHaveBeenCalled()
    })
  })
})