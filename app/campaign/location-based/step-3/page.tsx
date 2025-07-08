"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CampaignWizardLayout } from "@/components/campaign/wizard-layout"
import { CampaignDurationSelector } from "@/components/campaign/campaign-duration-selector"
import { WizardNavigation } from "@/components/campaign/wizard-navigation"

export default function LocationBasedStep3() {
  const router = useRouter()
  const [duration, setDuration] = useState(6)
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")

  const handleNext = () => {
    if (duration && startDate && endDate) {
      localStorage.setItem(
        "campaign-duration-location",
        JSON.stringify({
          months: duration,
          startDate,
          endDate,
        }),
      )
      router.push("/campaign/location-based/summary")
    }
  }

  const handleBack = () => {
    router.push("/campaign/location-based/step-2")
  }

  return (
    <CampaignWizardLayout
      currentStep={3}
      totalSteps={3}
      title="광고 기간을 알려주세요"
      subtitle="캠페인을 진행할 기간을 설정해주세요."
    >
      <CampaignDurationSelector
        duration={duration}
        startDate={startDate}
        endDate={endDate}
        onDurationChange={setDuration}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
      />

      <WizardNavigation
        onBack={handleBack}
        onNext={handleNext}
        nextDisabled={!duration || !startDate || !endDate}
        backLabel="이전 단계"
        nextLabel="캠페인 생성"
      />
    </CampaignWizardLayout>
  )
}
