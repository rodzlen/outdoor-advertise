import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { StepIndicator } from '@/components/campaign/enterprise/step-indicator'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'

// Mock the store
vi.mock('@/stores/campaign/enterprise-wizard-store')

describe('StepIndicator Component', () => {
  const mockSetCurrentStep = vi.fn()
  const mockCanProceedToStep = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('단계 표시', () => {
    it('4개의 단계가 모두 표시되어야 한다', () => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 1,
        completedSteps: [false, false, false, false],
        setCurrentStep: mockSetCurrentStep,
        canProceedToStep: mockCanProceedToStep
      } as any)

      render(<StepIndicator />)

      expect(screen.getByText('기간 및 예산')).toBeInTheDocument()
      expect(screen.getByText('위치 설정')).toBeInTheDocument()
      expect(screen.getByText('타겟 설정')).toBeInTheDocument()
      expect(screen.getByText('콘텐츠')).toBeInTheDocument()
    })

    it('현재 단계가 강조 표시되어야 한다', () => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 2,
        completedSteps: [true, false, false, false],
        setCurrentStep: mockSetCurrentStep,
        canProceedToStep: mockCanProceedToStep
      } as any)

      render(<StepIndicator />)

      const step2Button = screen.getByRole('button', { name: /2/ })
      expect(step2Button).toHaveClass('bg-blue-600')
      expect(step2Button).toHaveClass('text-white')
    })

    it('완료된 단계가 올바르게 표시되어야 한다', () => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 3,
        completedSteps: [true, true, false, false],
        setCurrentStep: mockSetCurrentStep,
        canProceedToStep: mockCanProceedToStep
      } as any)

      render(<StepIndicator />)

      const step1Button = screen.getByRole('button', { name: /1/ })
      const step2Button = screen.getByRole('button', { name: /2/ })

      // 완료된 단계는 체크 아이콘이 표시됨
      expect(step1Button).toHaveClass('bg-green-600')
      expect(step2Button).toHaveClass('bg-green-600')
    })
  })

  describe('단계 클릭 네비게이션', () => {
    it('완료된 단계를 클릭하면 해당 단계로 이동해야 한다', () => {
      mockCanProceedToStep.mockReturnValue(true)

      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 3,
        completedSteps: [true, true, false, false],
        setCurrentStep: mockSetCurrentStep,
        canProceedToStep: mockCanProceedToStep
      } as any)

      render(<StepIndicator />)

      const step1Button = screen.getByRole('button', { name: /1/ })
      fireEvent.click(step1Button)

      expect(mockSetCurrentStep).toHaveBeenCalledWith(1)
    })

    it('이동할 수 없는 단계는 클릭해도 이동하지 않아야 한다', () => {
      mockCanProceedToStep.mockReturnValue(false)

      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 1,
        completedSteps: [false, false, false, false],
        setCurrentStep: mockSetCurrentStep,
        canProceedToStep: mockCanProceedToStep
      } as any)

      render(<StepIndicator />)

      const step3Button = screen.getByRole('button', { name: /3/ })
      fireEvent.click(step3Button)

      expect(mockSetCurrentStep).not.toHaveBeenCalled()
      expect(step3Button).toHaveClass('cursor-not-allowed')
    })
  })

  describe('단계 간 연결선', () => {
    it('완료된 단계 간 연결선이 활성화되어야 한다', () => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 3,
        completedSteps: [true, true, false, false],
        setCurrentStep: mockSetCurrentStep,
        canProceedToStep: mockCanProceedToStep
      } as any)

      render(<StepIndicator />)

      const connectors = screen.getAllByRole('presentation')

      // 첫 번째 연결선 (1 -> 2)은 활성화
      expect(connectors[0]).toHaveClass('bg-green-600')

      // 두 번째 연결선 (2 -> 3)은 비활성화
      expect(connectors[1]).toHaveClass('bg-gray-200')
    })
  })

  describe('접근성', () => {
    it('각 단계에 적절한 aria-label이 있어야 한다', () => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 1,
        completedSteps: [false, false, false, false],
        setCurrentStep: mockSetCurrentStep,
        canProceedToStep: mockCanProceedToStep
      } as any)

      render(<StepIndicator />)

      expect(screen.getByLabelText('1단계: 기간 및 예산')).toBeInTheDocument()
      expect(screen.getByLabelText('2단계: 위치 설정')).toBeInTheDocument()
      expect(screen.getByLabelText('3단계: 타겟 설정')).toBeInTheDocument()
      expect(screen.getByLabelText('4단계: 콘텐츠')).toBeInTheDocument()
    })

    it('현재 단계에 aria-current 속성이 있어야 한다', () => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 2,
        completedSteps: [true, false, false, false],
        setCurrentStep: mockSetCurrentStep,
        canProceedToStep: mockCanProceedToStep
      } as any)

      render(<StepIndicator />)

      const currentStep = screen.getByRole('button', { name: /2/ })
      expect(currentStep).toHaveAttribute('aria-current', 'step')
    })
  })

  describe('반응형 디자인', () => {
    it('모바일에서는 단계 설명이 숨겨져야 한다', () => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 1,
        completedSteps: [false, false, false, false],
        setCurrentStep: mockSetCurrentStep,
        canProceedToStep: mockCanProceedToStep
      } as any)

      render(<StepIndicator className="text-xs md:text-sm" />)

      const descriptions = screen.getAllByText(/설정하세요|선택하세요|정의하세요|작성하세요/)
      descriptions.forEach(desc => {
        const parent = desc.parentElement
        expect(parent).toHaveClass('text-xs')
      })
    })
  })
})