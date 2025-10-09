'use client'

import { useEffect } from 'react'
import { WizardHeader } from '@/app/campaign/enterprise/_source/components/wizard-header'
import { WizardNavigation } from '@/app/campaign/enterprise/_source/components/wizard-navigation'
import { DurationSelector } from '@/app/campaign/enterprise/_source/components/steps/duration-selector'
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
        {/* Title */}
        <h1 className="text-2xl sm:text-3xl md:text-[40px] font-semibold text-neutral-800 text-center mb-12 sm:mb-16 md:mb-[88px] tracking-tight sm:tracking-[-0.5px] md:tracking-[-1px]">
          광고 집행 기간을 알려주세요
        </h1>

        {/* Duration Selector */}
        <DurationSelector />
      </main>

      {/* Navigation */}
      <WizardNavigation />
    </div>
  )
}
