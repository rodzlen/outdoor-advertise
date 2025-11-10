'use client'

import { useEffect } from 'react'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { WizardHeader } from '@/app/campaign/enterprise/_source/components/WizardHeader'
import { WizardNavigation } from '@/app/campaign/enterprise/_source/components/WizardNavigation'
import { LocationSelector } from '@/app/campaign/enterprise/_source/components/steps/LocationSelector'

export default function Step1Page() {
  const { setCurrentStep, reset } = useEnterpriseCampaignWizardStore()

  // 페이지 마운트 시 스토어 초기화 및 currentStep을 1로 설정
  useEffect(() => {
    reset() // 스토어 데이터 초기화
    setCurrentStep(1)
  }, [setCurrentStep, reset])

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px-120px)] py-8 sm:py-12 md:py-16">
        <div className="w-full max-w-[950px] px-2 sm:px-4 lg:px-8">
          {/* Step Title */}
          <div className="mb-8 sm:mb-10 md:mb-12 text-center">
            <h1 className="text-2xl sm:text-xl md:text-3xl font-semibold text-neutral-800 leading-[1.3] tracking-tight sm:tracking-[-0.5px] md:tracking-[-1px]">
              광고할 범위를 알려주세요
            </h1>
          </div>

          {/* Location Selection Component */}
          <LocationSelector />
        </div>
      </main>

      {/* Navigation */}
      <WizardNavigation />
    </div>
  )
}