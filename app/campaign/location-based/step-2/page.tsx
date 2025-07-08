"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CampaignWizardLayout } from "@/components/campaign/wizard-layout"
import { MonthlyBudgetSelector } from "@/components/campaign/monthly-budget-selector"
import { WizardNavigation } from "@/components/campaign/wizard-navigation"

export default function LocationBasedStep2() {
  const router = useRouter()
  const [minBudget, setMinBudget] = useState(100)
  const [maxBudget, setMaxBudget] = useState(300)

  const handleNext = () => {
    if (minBudget && maxBudget && minBudget <= maxBudget) {
      localStorage.setItem(
        "campaign-monthly-budget",
        JSON.stringify({
          min: minBudget,
          max: maxBudget,
        }),
      )
      router.push("/campaign/location-based/step-3")
    }
  }

  const handleBack = () => {
    router.push("/campaign/location-based/step-1")
  }

  return (
    <CampaignWizardLayout
      currentStep={2}
      totalSteps={3}
      title="월 광고 예산을 알려주세요"
      subtitle="매월 투입할 광고 예산 범위를 설정해주세요."
    >
      <MonthlyBudgetSelector
        minBudget={minBudget}
        maxBudget={maxBudget}
        onMinBudgetChange={setMinBudget}
        onMaxBudgetChange={setMaxBudget}
      />

      <WizardNavigation
        onBack={handleBack}
        onNext={handleNext}
        nextDisabled={!minBudget || !maxBudget || minBudget > maxBudget}
        backLabel="이전 단계"
        nextLabel="다음 단계"
      />
    </CampaignWizardLayout>
  )
}
