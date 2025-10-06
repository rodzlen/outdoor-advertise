'use client'

import { useLocalCampaignStore } from '@/stores/local-campaign-store'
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
    step1,
    step2,
    step3
  } = useLocalCampaignStore()

  const isLastStep = currentStep === 3  // Step 3 is the final step for local

  // Validation for each step
  const isStep1Completed = !!step1.selectedLocation
  const isStep2Completed = step2.monthlyBudget > 0
  const isStep3Completed = step3.aiPrompt.trim().length >= 1

  // Check if current step is completed
  const isCurrentStepCompleted =
    (currentStep === 1 && isStep1Completed) ||
    (currentStep === 2 && isStep2Completed) ||
    (currentStep === 3 && isStep3Completed)

  const allStepsCompleted = isStep1Completed && isStep2Completed && isStep3Completed

  const handleNext = () => {
    if (isLastStep && allStepsCompleted && onSubmit) {
      onSubmit()
    } else if (!isLastStep) {
      // Navigate to the next step page
      router.push(`/campaign/local/step-${currentStep + 1}`)
    }
  }

  const handlePrevious = () => {
    if (currentStep === 1) {
      router.push('/')
    } else {
      router.push(`/campaign/local/step-${currentStep - 1}`)
    }
  }

  return (
    <div className={`fixed bottom-0 left-0 right-0 bg-white ${className || ''}`}>
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-[800px] mx-auto flex items-center justify-between gap-6">
          {/* 이전 버튼 */}
          <button
            type="button"
            onClick={handlePrevious}
            disabled={isSubmitting}
            className={`px-5 py-3.5 rounded-[100px] text-[14px] font-normal transition-all duration-200 tracking-[-0.35px] min-w-[121px] ${
              isSubmitting
                ? 'bg-white text-neutral-400 border border-neutral-100 cursor-not-allowed'
                : 'bg-white text-neutral-600 border border-neutral-100 hover:border-neutral-200'
            }`}
          >
            이전
          </button>

          {/* 다음/완료 버튼 */}
          <button
            type="button"
            onClick={handleNext}
            disabled={(!isCurrentStepCompleted && !isLastStep) ||
                     (isLastStep && !allStepsCompleted) ||
                     isSubmitting}
            className={`px-5 py-3.5 rounded-[100px] text-[14px] font-semibold transition-all duration-200 tracking-[-0.35px] min-w-[121px] ${
              (!isCurrentStepCompleted && !isLastStep) ||
              (isLastStep && !allStepsCompleted) ||
              isSubmitting
                ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                : 'bg-neutral-800 text-white hover:bg-gray-800'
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