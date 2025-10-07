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
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px-120px)] px-4 py-8 sm:py-12 md:py-16">
        {/* Title */}
        <h1 className="text-responsive-heading-xl text-neutral-800 mb-12 sm:mb-16 md:mb-20 text-center">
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
