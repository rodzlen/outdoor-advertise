'use client'

import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { useRouter } from 'next/navigation'

interface WizardNavigationProps {
  className?: string
  onSubmit?: () => void
  isSubmitting?: boolean
}

export function WizardNavigation({
  className,
  onSubmit,
  isSubmitting = false
}: WizardNavigationProps) {
  const router = useRouter()
  const {
    currentStep,
    goToPreviousStep,
    goToNextStep,
    completedSteps
  } = useEnterpriseCampaignWizardStore()

  const isLastStep = currentStep === 4  // Step 4 is now the final step
  const isCurrentStepCompleted = completedSteps[currentStep - 1]
  const allStepsCompleted = completedSteps.slice(0, 4).every(Boolean)  // Check first 4 steps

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
    <div className={`fixed bottom-0 left-0 right-0 bg-white ${className || ''}`}>
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-[800px] mx-auto flex items-center justify-between gap-6">
          {/* 이전 버튼 */}
          <button
            onClick={handlePrevious}
            disabled={isSubmitting}
            className={`px-5 py-3.5 rounded-[100px] text-[14px] font-normal transition-all duration-200 tracking-[-0.35px] min-w-[121px] ${
              isSubmitting
                ? 'bg-white text-[#999999] border border-[#f1f1f5] cursor-not-allowed'
                : 'bg-white text-[#555555] border border-[#f1f1f5] hover:border-[#e5e5ec]'
            }`}
          >
            이전
          </button>

          {/* 다음/완료 버튼 */}
          <button
            onClick={handleNext}
            disabled={(!isCurrentStepCompleted && !isLastStep) ||
                     (isLastStep && !allStepsCompleted) ||
                     isSubmitting}
            className={`px-5 py-3.5 rounded-[100px] text-[14px] font-semibold transition-all duration-200 tracking-[-0.35px] min-w-[121px] ${
              (!isCurrentStepCompleted && !isLastStep) ||
              (isLastStep && !allStepsCompleted) ||
              isSubmitting
                ? 'bg-[#e5e5ec] text-[#999999] cursor-not-allowed'
                : 'bg-[#111111] text-white hover:bg-gray-800'
            }`}
          >
            {isSubmitting ? (
              '제출 중...'
            ) : isLastStep ? (
              '캠페인 생성'
            ) : (
              '다음'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}