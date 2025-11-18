'use client'

import { useEffect } from 'react'
import { useLocalCampaignStore } from '@/stores/local-campaign-store'
import { LocationSelector } from '@/components/LocationSelector'
import { WizardHeader } from '@/app/campaign/local/_source/components/WizardHeader'
import { WizardNavigation } from '@/app/campaign/local/_source/components/WizardNavigation'
import type { LocationDetail } from '@/services/location/naver-search.service'

export default function LocalCampaignStep1Page() {
  const { step1, updateStep1, setCurrentStep, resetCampaign, setStepCompleted } = useLocalCampaignStore()

  useEffect(() => {
    resetCampaign() // 스토어 데이터 초기화
    setCurrentStep(1)
  }, [setCurrentStep, resetCampaign])

  // 단계 완료 여부 체크
  useEffect(() => {
    setStepCompleted(1, (step1.selectedLocations?.length || 0) > 0)
  }, [step1.selectedLocations, setStepCompleted])

  const handleLocationSelect = (location: string) => {
    const currentLocations = step1.selectedLocations || []
    const currentDetails = step1.locationDetails || []
    
    // 이미 선택된 지역이면 제거, 아니면 추가 (최대 5개)
    if (currentLocations.includes(location)) {
      const newLocations = currentLocations.filter(loc => loc !== location)
      const newDetails = currentDetails.filter(detail => detail.displayName !== location)
      
      updateStep1({
        selectedLocations: newLocations,
        locationDetails: newDetails,
        searchAddress: newLocations.join(', '),
        selectedLocation: newLocations.length > 0 ? newLocations[0] : null
      })
    } else if (currentLocations.length < 5) {
      const newLocations = [...currentLocations, location]
      
      updateStep1({
        selectedLocations: newLocations,
        locationDetails: currentDetails,
        searchAddress: newLocations.join(', '),
        selectedLocation: newLocations[0]
      })
    }
  }

  const handleLocationDetailSelect = (detail: LocationDetail) => {
    console.log('🏪 [Local Campaign Store] Saving full location detail:', detail)
    
    const currentLocations = step1.selectedLocations || []
    const currentDetails = step1.locationDetails || []
    
    // 기존 상세 정보 업데이트 또는 추가
    const existingIndex = currentDetails.findIndex(d => d.displayName === detail.displayName)
    let newDetails: LocationDetail[]
    
    if (existingIndex >= 0) {
      newDetails = [...currentDetails]
      newDetails[existingIndex] = detail
    } else {
      newDetails = [...currentDetails, detail]
    }
    
    updateStep1({
      locationDetails: newDetails,
      locationDetail: newDetails[0] // 하위 호환성
    })
    
    console.log('✅ [Local Campaign Store] Location detail saved successfully')
  }

  const handleLocationRemove = (locationToRemove: string) => {
    const currentLocations = step1.selectedLocations || []
    const currentDetails = step1.locationDetails || []
    
    const newLocations = currentLocations.filter(loc => loc !== locationToRemove)
    const newDetails = currentDetails.filter(detail => detail.displayName !== locationToRemove)
    
    updateStep1({
      selectedLocations: newLocations,
      locationDetails: newDetails,
      searchAddress: newLocations.join(', '),
      selectedLocation: newLocations.length > 0 ? newLocations[0] : null,
      locationDetail: newDetails.length > 0 ? newDetails[0] : null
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
          <div>
            <LocationSelector
              selectedAreas={step1.selectedLocations || []}
              onLocationSelect={handleLocationSelect}
              onLocationDetailSelect={handleLocationDetailSelect}
              onLocationRemove={handleLocationRemove}
              allowMultiple={true}
              showQuickSelect={false}
              searchPlaceholder="원하는 지역을 직접 검색해 보세요."
              maxResults={8}
              selectedDisplayStyle="chips"
            />
            {/* 선택 개수 안내 */}
            {(step1.selectedLocations?.length || 0) > 0 && (
              <div className="mt-4 text-sm text-neutral-600">
                {step1.selectedLocations?.length}/5개 지역 선택됨
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Navigation */}
      <WizardNavigation />
    </div>
  )
}