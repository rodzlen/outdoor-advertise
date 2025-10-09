'use client'

import { useEffect, useState } from 'react'
import { useLocalCampaignStore } from '@/stores/local-campaign-store'
import { LocationSelector } from '@/components/shared/location-selector'
import { WizardHeader } from '@/app/campaign/local/_source/components/wizard-header'
import { WizardNavigation } from '@/app/campaign/local/_source/components/wizard-navigation'
import type { LocationDetail } from '@/services/location/naver-search.service'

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

  const handleLocationDetailSelect = (detail: LocationDetail) => {
    console.log('🏪 [Local Campaign Store] Saving full location detail:', detail)
    setSelectedLocation(detail.displayName)
    updateStep1({
      searchAddress: detail.displayName,
      selectedLocation: detail.displayName,
      locationDetail: detail
    })
    console.log('✅ [Local Campaign Store] Location detail saved successfully')
  }

  const handleLocationRemove = () => {
    setSelectedLocation(null)
    updateStep1({
      searchAddress: '',
      selectedLocation: null,
      locationDetail: null
    })
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px-120px)] py-8">
        <div className="w-full max-w-[618px] px-4 sm:px-6 lg:px-8">
          {/* 타이틀 */}
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-semibold text-neutral-800 text-center mb-6 sm:mb-8 md:mb-10 lg:mb-12 leading-tight sm:leading-snug lg:leading-[1.3] tracking-tight sm:tracking-[-0.5px] lg:tracking-[-1px]">
            광고할 주소를 알려주세요
          </h1>

          {/* 설명 텍스트 */}
          <p className="text-sm sm:text-base font-semibold text-neutral-800 mb-4 sm:mb-5 lg:mb-6">
            원하는 지역을 입력해 주세요.
          </p>

          {/* LocationSelector 컴포넌트 사용 */}
          <LocationSelector
            selectedLocation={selectedLocation}
            onLocationSelect={handleLocationSelect}
            onLocationDetailSelect={handleLocationDetailSelect}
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