"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CampaignWizardLayout } from "@/components/campaign/wizard-layout"
import { DurationSelector } from "@/components/campaign/duration-selector"
import { WizardNavigation } from "@/components/campaign/wizard-navigation"

export default function RangeBasedStep2() {
  const router = useRouter()
  const [duration, setDuration] = useState(6)
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")

  const handleNext = () => {
    if (duration && startDate && endDate) {
      localStorage.setItem(
        "campaign-duration",
        JSON.stringify({
          months: duration,
          startDate,
          endDate,
        }),
      )
      router.push("/campaign/range-based/step-3")
    }
  }

  const handleBack = () => {
    router.push("/campaign/range-based/step-1")
  }

  return (
    <CampaignWizardLayout
      currentStep={2}
      totalSteps={3}
      title="광고 기간을 알려주세요"
      subtitle="캠페인 진행 기간과 시작일을 설정해주세요."
    >
      <DurationSelector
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
        nextLabel="다음 단계"
      />
    </CampaignWizardLayout>
  )
}
