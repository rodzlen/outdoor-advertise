'use client'

import { useEffect } from 'react'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { WizardHeader } from '@/components/campaign/enterprise/wizard-header'
import { WizardNavigation } from '@/components/campaign/enterprise/wizard-navigation'
import { LocationSelector } from '@/components/campaign/enterprise/steps/location-selector'

export default function Step1Page() {
  const { setCurrentStep } = useEnterpriseCampaignWizardStore()

  // 페이지 마운트 시 currentStep을 1로 설정
  useEffect(() => {
    setCurrentStep(1)
  }, [setCurrentStep])

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px-120px)]">
        <div className="w-full max-w-[950px] px-4">
          {/* Step Title */}
          <div className="mb-12 text-center">
            <h1 className="text-[40px] font-semibold text-[#111111] leading-[1.3] tracking-[-1px]">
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