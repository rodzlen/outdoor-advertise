'use client'

import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'

interface WizardHeaderProps {
  className?: string
}

export function WizardHeader({ className }: WizardHeaderProps) {
  const { currentStep } = useEnterpriseCampaignWizardStore()

  return (
    <div className={`bg-white h-20 flex items-center justify-center ${className || ''}`}>
      <div className="text-[16px] font-semibold text-neutral-500 tracking-[-0.4px]">
        캠페인 생성 {currentStep} / 4 단계
      </div>
    </div>
  )
}