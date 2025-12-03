'use client'

import { useEffect } from 'react'
import { WizardHeader } from '@/app/campaign/enterprise/_source/components/WizardHeader'
import { WizardNavigation } from '@/app/campaign/enterprise/_source/components/WizardNavigation'
import { DurationSelector } from '@/app/campaign/enterprise/_source/components/steps/DurationSelector'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'

export default function Step2Page() {
  const { setCurrentStep } = useEnterpriseCampaignWizardStore()

  // 페이지 마운트 시 currentStep을 2로 설정
  useEffect(() => {
    setCurrentStep(2)
  }, [setCurrentStep])

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex min-h-[calc(100vh-80px-120px)] flex-col items-center justify-center px-4 py-8 sm:py-12 md:py-16">
        <div className="flex w-full max-w-[950px] flex-col items-center gap-20 px-2 sm:px-4 lg:px-8">
          {/* Title */}
          <h1 className="text-center text-2xl font-semibold tracking-tight text-neutral-800 sm:text-3xl sm:tracking-[-0.5px] md:text-[40px] md:tracking-[-1px]">
            광고 집행 기간을 알려주세요
          </h1>

          {/* Duration Selector */}
          <DurationSelector />
        </div>
      </main>
      <WizardNavigation />
    </div>
  )
}
