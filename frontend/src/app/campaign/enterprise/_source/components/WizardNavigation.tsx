'use client'

import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { useRouter } from 'next/navigation'

interface WizardNavigationProps {
  className?: string
  onSubmit?: () => void
  isSubmitting?: boolean
  disabled?: boolean
}

export function WizardNavigation({
  className,
  onSubmit,
  isSubmitting = false,
  disabled = false,
}: WizardNavigationProps) {
  const router = useRouter()
  const { currentStep, goToPreviousStep, goToNextStep, completedSteps } =
    useEnterpriseCampaignWizardStore()

  const isLastStep = currentStep === 4 // Step 4 is now the final step
  const isCurrentStepCompleted = completedSteps[currentStep - 1]
  const allStepsCompleted = completedSteps.slice(0, 4).every(Boolean) // Check first 4 steps

  const handleNext = () => {
    if (isLastStep && allStepsCompleted && onSubmit) {
      onSubmit()
    } else if (!isLastStep) {
      goToNextStep()
      // Navigate to the next step page
      router.push(`/campaign/enterprise/step-${currentStep + 1}`)
    }
  }

  const handlePrevious = () => {
    if (currentStep === 1) {
      router.push('/')
    } else {
      goToPreviousStep()
      // Navigate to the previous step page
      router.push(`/campaign/enterprise/step-${currentStep - 1}`)
    }
  }

  return (
    <div className={`bottom-0 left-0 border-gray-200 bg-white ${className || ''}`}>
      <div className="container mx-auto px-4 py-8">
        <div className="mx-auto flex max-w-[800px] items-center justify-between gap-6">
          {/* 이전 버튼 */}
          <button
            onClick={handlePrevious}
            disabled={isSubmitting}
            className={`min-w-[121px] cursor-pointer rounded-[100px] px-5 py-3.5 text-[14px] font-normal tracking-[-0.35px] transition-all duration-200 ${
              isSubmitting
                ? 'cursor-not-allowed border border-neutral-100 bg-white text-neutral-400'
                : 'border border-neutral-100 bg-white text-neutral-600 hover:border-neutral-200'
            }`}
          >
            이전
          </button>

          {/* 다음/완료 버튼 */}
          <button
            onClick={handleNext}
            disabled={
              (!isCurrentStepCompleted && !isLastStep) ||
              (isLastStep && !allStepsCompleted) ||
              isSubmitting ||
              disabled
            }
            className={`min-w-[121px] rounded-[100px] px-5 py-3.5 text-[14px] font-semibold tracking-[-0.35px] transition-all duration-200 ${
              (!isCurrentStepCompleted && !isLastStep) ||
              (isLastStep && !allStepsCompleted) ||
              isSubmitting ||
              disabled
                ? 'cursor-not-allowed bg-neutral-200 text-neutral-400'
                : 'cursor-pointer bg-neutral-800 text-white hover:bg-gray-800'
            }`}
          >
            {isSubmitting ? '제출 중...' : isLastStep ? '캠페인 생성' : '다음'}
          </button>
        </div>
      </div>
    </div>
  )
}
