'use client'

import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { WizardHeader } from '@/app/campaign/enterprise/_source/components/WizardHeader'
import { WizardNavigation } from '@/app/campaign/enterprise/_source/components/WizardNavigation'
import { BudgetInput } from '@/app/campaign/enterprise/_source/components/steps/BudgetInput'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'

type FormData = {
  budget: number
}

export default function Step3Page() {
  const { budget, setBudget, setCurrentStep } = useEnterpriseCampaignWizardStore()

  const { control, setValue, watch } = useForm<FormData>({
    defaultValues: {
      budget: budget || 10000000 // 기본값 1천만원
    },
    mode: 'onChange'
  })

  const watchedBudget = watch('budget')

  // 페이지 마운트 시 currentStep을 3으로 설정
  useEffect(() => {
    setCurrentStep(3)
  }, [setCurrentStep])

  // Store와 form 동기화 - watchedBudget이 변경될 때만
  useEffect(() => {
    if (watchedBudget !== undefined) {
      setBudget(watchedBudget)
    }
  }, [watchedBudget, setBudget])

  // 초기값 설정 - 컴포넌트 마운트 시 한 번만
  useEffect(() => {
    if (budget) {
      setValue('budget', budget)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content - Centered Layout */}
      <main className="flex min-h-[calc(100vh-80px-120px)] flex-col items-center justify-center px-4 py-8 sm:py-12 md:py-16">
        <div className="w-full max-w-[950px] px-2 sm:px-4 lg:px-8">
          {/* Step Title - Centered and Responsive */}
          <h1 className="text-2xl sm:text-3xl md:text-[40px] font-semibold text-neutral-800 text-center mb-12 sm:mb-16 md:mb-[88px] tracking-tight sm:tracking-[-0.5px] md:tracking-[-1px]">
            총 광고 예산을 알려주세요
          </h1>

          {/* Budget Input Component with Controller - Centered */}
          <Controller
            name="budget"
            control={control}
            rules={{
              min: {
                value: 10000000,
                message: '최소 예산은 1천만원입니다'
              },
              max: {
                value: 9900000000,
                message: '최대 예산은 99억원입니다'
              }
            }}
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <BudgetInput
                value={value}
                onChange={onChange}
                minValue={10000000} // 1천만원
                maxValue={9900000000} // 99억원
                error={error?.message}
              />
            )}
          />
        </div>
      </main>
      <WizardNavigation />
    </div>
  )
}