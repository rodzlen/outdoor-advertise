"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CampaignWizardLayout } from "@/components/campaign/wizard-layout"
import { LocationSelector } from "@/components/campaign/location-selector"
import { WizardNavigation } from "@/components/campaign/wizard-navigation"

export default function RangeBasedStep1() {
  const router = useRouter()
  const [selectedLocations, setSelectedLocations] = useState<string[]>([])

  const handleNext = () => {
    if (selectedLocations.length > 0) {
      // Store selections in localStorage or state management
      localStorage.setItem("campaign-locations", JSON.stringify(selectedLocations))
      router.push("/campaign/range-based/step-2")
    }
  }

  const handleBack = () => {
    router.push("/")
  }

  return (
    <CampaignWizardLayout
      currentStep={1}
      totalSteps={3}
      title="광고할 범위를 선택해주세요"
      subtitle="캠페인을 진행할 지역을 선택하세요. 여러 지역을 선택할 수 있습니다."
    >
      <LocationSelector selectedLocations={selectedLocations} onLocationChange={setSelectedLocations} />

      <WizardNavigation
        onBack={handleBack}
        onNext={handleNext}
        nextDisabled={selectedLocations.length === 0}
        backLabel="홈으로"
        nextLabel="다음 단계"
      />
    </CampaignWizardLayout>
  )
}
