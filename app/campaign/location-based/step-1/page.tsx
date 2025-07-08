"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CampaignWizardLayout } from "@/components/campaign/wizard-layout"
import { BusinessAddressSelector } from "@/components/campaign/business-address-selector"
import { WizardNavigation } from "@/components/campaign/wizard-navigation"

export default function LocationBasedStep1() {
  const router = useRouter()
  const [address, setAddress] = useState("")
  const [detailAddress, setDetailAddress] = useState("")

  const handleNext = () => {
    if (address.trim()) {
      localStorage.setItem(
        "campaign-address",
        JSON.stringify({
          address: address.trim(),
          detailAddress: detailAddress.trim(),
        }),
      )
      router.push("/campaign/location-based/step-2")
    }
  }

  const handleBack = () => {
    router.push("/")
  }

  return (
    <CampaignWizardLayout
      currentStep={1}
      totalSteps={3}
      title="광고할 사업장 주소를 알려주세요"
      subtitle="정확한 주소를 입력하면 주변 최적의 광고 매체를 추천해드립니다."
    >
      <BusinessAddressSelector
        address={address}
        detailAddress={detailAddress}
        onAddressChange={setAddress}
        onDetailAddressChange={setDetailAddress}
      />

      <WizardNavigation
        onBack={handleBack}
        onNext={handleNext}
        nextDisabled={!address.trim()}
        backLabel="홈으로"
        nextLabel="다음 단계"
      />
    </CampaignWizardLayout>
  )
}
