"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CampaignWizardLayout } from "@/components/campaign/wizard-layout"
import { BudgetSelector } from "@/components/campaign/budget-selector"
import { WizardNavigation } from "@/components/campaign/wizard-navigation"

export default function RangeBasedStep3() {
  const router = useRouter()
  const [minBudget, setMinBudget] = useState(5000)
  const [maxBudget, setMaxBudget] = useState(12000)

  const handleNext = () => {
    if (minBudget && maxBudget && minBudget <= maxBudget) {
      localStorage.setItem(
        "campaign-budget",
        JSON.stringify({
          min: minBudget,
          max: maxBudget,
        }),
      )
      router.push("/campaign/range-based/summary")
    }
  }

  const handleBack = () => {
    router.push("/campaign/range-based/step-2")
  }

  return (
    <CampaignWizardLayout
      currentStep={3}
      totalSteps={3}
      title="총 광고 예산을 알려주세요"
      subtitle="캠페인에 투입할 예산 범위를 설정해주세요."
    >
      <BudgetSelector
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
        nextLabel="캠페인 생성"
      />
    </CampaignWizardLayout>
  )
}
