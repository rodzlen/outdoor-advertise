'use client'

import { useEffect, useState } from 'react'
import { useLocalCampaignStore } from '@/stores/local-campaign-store'
import { LocationSelector } from '@/components/shared/location-selector'
import { WizardHeader } from '@/components/campaign/local/wizard-header'
import { WizardNavigation } from '@/components/campaign/local/wizard-navigation'

export default function LocalCampaignStep1Page() {
  const { step1, updateStep1, setCurrentStep } = useLocalCampaignStore()
  const [selectedLocation, setSelectedLocation] = useState<string | null>(step1.selectedLocation)

  useEffect(() => {
    setCurrentStep(1)
  }, [setCurrentStep])

  const handleLocationSelect = (location: string) => {
    setSelectedLocation(location)
    updateStep1({
      searchAddress: location,
      selectedLocation: location
    })
  }

  const handleLocationRemove = () => {
    setSelectedLocation(null)
    updateStep1({
      searchAddress: '',
      selectedLocation: null
    })
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px-120px)]">
        <div className="w-full max-w-[618px] px-4">
          {/* 타이틀 */}
          <h1 className="text-[40px] font-semibold text-[#111111] text-center mb-12 leading-[1.3]">
            광고할 주소를 알려주세요
          </h1>

          {/* 설명 텍스트 */}
          <p className="text-base font-semibold text-[#111111] mb-6">
            원하는 지역을 입력해 주세요.
          </p>

          {/* LocationSelector 컴포넌트 사용 */}
          <LocationSelector
            selectedLocation={selectedLocation}
            onLocationSelect={handleLocationSelect}
            onLocationRemove={handleLocationRemove}
            allowMultiple={false}
            showQuickSelect={false}
            searchPlaceholder="원하는 지역을 직접 검색해 보세요."
            maxResults={8}
          />
        </div>
      </main>

      {/* Navigation */}
      <WizardNavigation />
    </div>
  )
}