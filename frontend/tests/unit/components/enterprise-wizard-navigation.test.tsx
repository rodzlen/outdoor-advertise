import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { WizardNavigation } from '@/components/campaign/enterprise/wizard-navigation'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'

// Mock the store
vi.mock('@/stores/campaign/enterprise-wizard-store')

describe('WizardNavigation Component', () => {
  const mockGoToPreviousStep = vi.fn()
  const mockGoToNextStep = vi.fn()
  const mockOnSubmit = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('첫 번째 단계', () => {
    beforeEach(() => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 1,
        goToPreviousStep: mockGoToPreviousStep,
        goToNextStep: mockGoToNextStep,
        isWizardCompleted: () => false,
        completedSteps: [false, false, false, false]
      } as any)
    })

    it('이전 버튼이 비활성화되어야 한다', () => {
      render(<WizardNavigation />)

      const prevButton = screen.getByText('이전')
      expect(prevButton).toBeDisabled()
      expect(prevButton).toHaveClass('bg-[#F1F1F5]')
      expect(prevButton).toHaveClass('text-gray-400')
    })

    it('다음 버튼이 비활성화되어야 한다 (단계가 완료되지 않은 경우)', () => {
      render(<WizardNavigation />)

      const nextButton = screen.getByText('다음')
      expect(nextButton).toBeDisabled()
      expect(nextButton).toHaveClass('bg-[#F1F1F5]')
    })

    it('단계 표시가 올바르게 나타나야 한다', () => {
      render(<WizardNavigation />)

      expect(screen.getByText('1 / 4 단계')).toBeInTheDocument()
    })
  })

  describe('중간 단계 (2단계)', () => {
    beforeEach(() => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 2,
        goToPreviousStep: mockGoToPreviousStep,
        goToNextStep: mockGoToNextStep,
        isWizardCompleted: () => false,
        completedSteps: [true, false, false, false]
      } as any)
    })

    it('이전 버튼이 활성화되고 클릭 가능해야 한다', () => {
      render(<WizardNavigation />)

      const prevButton = screen.getByText('이전')
      expect(prevButton).not.toBeDisabled()
      expect(prevButton).toHaveClass('bg-[#111111]')

      fireEvent.click(prevButton)
      expect(mockGoToPreviousStep).toHaveBeenCalledTimes(1)
    })

    it('단계가 완료되면 다음 버튼이 활성화되어야 한다', () => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 2,
        goToPreviousStep: mockGoToPreviousStep,
        goToNextStep: mockGoToNextStep,
        isWizardCompleted: () => false,
        completedSteps: [true, true, false, false]
      } as any)

      render(<WizardNavigation />)

      const nextButton = screen.getByText('다음')
      expect(nextButton).not.toBeDisabled()
      expect(nextButton).toHaveClass('bg-[#111111]')

      fireEvent.click(nextButton)
      expect(mockGoToNextStep).toHaveBeenCalledTimes(1)
    })
  })

  describe('마지막 단계 (4단계)', () => {
    beforeEach(() => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 4,
        goToPreviousStep: mockGoToPreviousStep,
        goToNextStep: mockGoToNextStep,
        isWizardCompleted: () => false,
        completedSteps: [true, true, true, false]
      } as any)
    })

    it('다음 버튼 대신 "캠페인 생성" 버튼이 표시되어야 한다', () => {
      render(<WizardNavigation onSubmit={mockOnSubmit} />)

      expect(screen.queryByText('다음')).not.toBeInTheDocument()
      expect(screen.getByText('캠페인 생성')).toBeInTheDocument()
    })

    it('모든 단계가 완료되면 제출 버튼이 활성화되어야 한다', () => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 4,
        goToPreviousStep: mockGoToPreviousStep,
        goToNextStep: mockGoToNextStep,
        isWizardCompleted: () => true,
        completedSteps: [true, true, true, true]
      } as any)

      render(<WizardNavigation onSubmit={mockOnSubmit} />)

      const submitButton = screen.getByText('캠페인 생성')
      expect(submitButton).not.toBeDisabled()

      fireEvent.click(submitButton)
      expect(mockOnSubmit).toHaveBeenCalledTimes(1)
    })

    it('제출 중일 때 버튼이 비활성화되어야 한다', () => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 4,
        goToPreviousStep: mockGoToPreviousStep,
        goToNextStep: mockGoToNextStep,
        isWizardCompleted: () => true,
        completedSteps: [true, true, true, true]
      } as any)

      render(<WizardNavigation onSubmit={mockOnSubmit} isSubmitting={true} />)

      const submitButton = screen.getByText('처리 중...')
      expect(submitButton).toBeDisabled()
    })
  })

  describe('안내 메시지', () => {
    it('단계가 완료되지 않은 경우 안내 메시지가 표시되어야 한다', () => {
      vi.mocked(useEnterpriseCampaignWizardStore).mockReturnValue({
        currentStep: 1,
        goToPreviousStep: mockGoToPreviousStep,
        goToNextStep: mockGoToNextStep,
        isWizardCompleted: () => false,
        completedSteps: [false, false, false, false]
      } as any)

      render(<WizardNavigation />)

      expect(screen.getByText('현재 단계를 완료하면 다음 단계로 진행할 수 있습니다')).toBeInTheDocument()
    })
  })
})