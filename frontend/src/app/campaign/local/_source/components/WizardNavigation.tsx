'use client'

import { useState } from 'react'
import { useLocalCampaignStore } from '@/stores/local-campaign-store'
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
  const { currentStep, step1, step2, step3 } = useLocalCampaignStore()
  const [isNavigating, setIsNavigating] = useState(false)

  const isLastStep = currentStep === 3 // Step 3 is the final step for local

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
      setIsNavigating(true)
      router.push(`/campaign/local/step-${currentStep + 1}`)
    }
  }

  const handlePrevious = () => {
    setIsNavigating(true)
    if (currentStep === 1) {
      router.push('/')
    } else {
      router.push(`/campaign/local/step-${currentStep - 1}`)
    }
  }

  return (
    <div className={`bottom-0 left-0 border-gray-200 bg-white ${className || ''}`}>
      <div className="container mx-auto px-4 py-8">
        <div className="mx-auto flex max-w-[800px] items-center justify-between gap-6">
          {/* 이전 버튼 */}
          <button
            type="button"
            onClick={handlePrevious}
            disabled={isSubmitting || isNavigating}
            className={`min-w-[121px] cursor-pointer rounded-[100px] px-5 py-3.5 text-[14px] font-normal tracking-[-0.35px] transition-all duration-200 disabled:font-normal ${
              isSubmitting || isNavigating
                ? 'cursor-not-allowed border border-neutral-100 bg-white text-neutral-400'
                : 'border border-neutral-100 bg-white text-neutral-600 hover:border-neutral-200'
            }`}
          >
            이전
          </button>

          {/* 다음/완료 버튼 */}
          <button
            type="button"
            onClick={handleNext}
            disabled={
              (!isCurrentStepCompleted && !isLastStep) ||
              (isLastStep && !allStepsCompleted) ||
              isSubmitting ||
              isNavigating ||
              disabled
            }
            className={`min-w-[121px] rounded-[100px] px-5 py-3.5 text-[14px] font-semibold tracking-[-0.35px] transition-all duration-200 ${
              (!isCurrentStepCompleted && !isLastStep) ||
              (isLastStep && !allStepsCompleted) ||
              isSubmitting ||
              isNavigating ||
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
