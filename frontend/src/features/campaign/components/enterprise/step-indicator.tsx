'use client'

import { CheckIcon } from 'lucide-react'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'

const STEPS = [
  {
    number: 1,
    title: '기간 및 예산',
    description: '광고 기간과 예산을 설정하세요',
  },
  {
    number: 2,
    title: '위치 설정',
    description: '타겟팅할 위치를 선택하세요',
  },
  {
    number: 3,
    title: '타겟 설정',
    description: '대상 고객을 정의하세요',
  },
  {
    number: 4,
    title: '콘텐츠',
    description: '캠페인 콘텐츠를 작성하세요',
  },
]

interface StepIndicatorProps {
  className?: string
}

export function StepIndicator({ className }: StepIndicatorProps) {
  const {
    currentStep,
    completedSteps,
    canProceedToStep,
    setCurrentStep
  } = useEnterpriseCampaignWizardStore()

  const handleStepClick = (stepNumber: number) => {
    // 이미 완료된 단계이거나 진행 가능한 단계만 클릭 허용
    if (stepNumber === currentStep) return

    if (stepNumber < currentStep || canProceedToStep(stepNumber)) {
      setCurrentStep(stepNumber)
    }
  }

  return (
    <div className={`bg-white border-b border-gray-200 ${className || ''}`}>
      <div className="px-6 py-6">
        <nav>
          <ol className="flex items-center justify-between">
            {STEPS.map((step, stepIndex) => {
              const isCompleted = completedSteps[stepIndex]
              const isCurrent = step.number === currentStep
              const canNavigate = step.number === currentStep ||
                                step.number < currentStep ||
                                canProceedToStep(step.number)

              return (
                <li key={step.number} className="flex-1">
                  <div className="flex items-center">
                    {/* 단계 원 */}
                    <button
                      onClick={() => handleStepClick(step.number)}
                      disabled={!canNavigate}
                      className={`relative flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all duration-200 ${
                        isCompleted
                          ? 'bg-green-500 border-green-500 text-white hover:bg-green-600'
                          : isCurrent
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : canNavigate
                          ? 'border-gray-300 text-gray-500 hover:border-blue-300 hover:text-blue-600'
                          : 'border-gray-200 text-gray-300 cursor-not-allowed'
                      } ${
                        canNavigate && !isCompleted && !isCurrent
                          ? 'cursor-pointer'
                          : canNavigate
                          ? 'cursor-pointer'
                          : 'cursor-not-allowed'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckIcon className="w-5 h-5" />
                      ) : (
                        <span className="text-sm font-semibold">
                          {step.number}
                        </span>
                      )}
                    </button>

                    {/* 연결선 (마지막 단계가 아닌 경우) */}
                    {stepIndex < STEPS.length - 1 && (
                      <div
                        className={`flex-1 h-0.5 mx-4 transition-colors duration-200 ${
                          isCompleted ? 'bg-green-500' : 'bg-gray-200'
                        }`}
                      />
                    )}
                  </div>

                  {/* 단계 정보 */}
                  <div className="mt-3 text-center max-w-[140px]">
                    <p
                      className={`text-sm font-medium transition-colors duration-200 ${
                        isCurrent
                          ? 'text-blue-600'
                          : isCompleted
                          ? 'text-green-600'
                          : canNavigate
                          ? 'text-gray-700'
                          : 'text-gray-400'
                      }`}
                    >
                      {step.title}
                    </p>
                    <p
                      className={`text-xs mt-1 transition-colors duration-200 ${
                        isCurrent
                          ? 'text-blue-500'
                          : isCompleted
                          ? 'text-green-500'
                          : 'text-gray-500'
                      }`}
                    >
                      {step.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </nav>
      </div>
    </div>
  )
}