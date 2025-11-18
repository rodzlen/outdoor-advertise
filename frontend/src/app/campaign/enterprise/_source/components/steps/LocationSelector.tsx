'use client'

import { useEffect } from 'react'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { LocationSelector as SharedLocationSelector } from '@/components/LocationSelector'
import type { LocationDetail } from '@/services/location/naver-search.service'

// Keep original component for backward compatibility
// This is now a wrapper around the shared LocationSelector
export function LocationSelector() {
  const {
    currentCampaign,
    updateLocationSelection,
    setStepCompleted,
  } = useEnterpriseCampaignWizardStore()

  const selectedAreas = currentCampaign.locationSelection?.selectedAreas || []
  const locationDetails = currentCampaign.locationSelection?.locationDetails || []

  // Mark step 1 as completed when areas are selected
  useEffect(() => {
    setStepCompleted(1, selectedAreas.length > 0)
  }, [selectedAreas.length, setStepCompleted])

  const handleLocationSelect = (location: string) => {
    // 대한민국 전 지역 선택 시 다른 모든 선택을 제거하고 전국만 선택
    if (location === '대한민국 전 지역') {
      const nationalDetail: LocationDetail = {
        displayName: '대한민국 전 지역',
        displayAddress: '전국',
        legalCode: '0000000000',
        adminCode: '0000000000',
        region: {
          sido: '전국',
          sigungu: '',
          dong: ''
        },
        coordinates: { x: '0', y: '0' }
      }
      
      updateLocationSelection({
        selectedAreas: [location],
        locationDetails: [nationalDetail]
      })
    } else if (['서울특별시', '부산광역시'].includes(location)) {
      // 전국이 선택되어 있으면 제거하고 새로운 지역 추가
      const filteredAreas = selectedAreas.filter(area => area !== '대한민국 전 지역')
      const filteredDetails = locationDetails.filter(detail => detail.displayName !== '대한민국 전 지역')
      
      // 이미 선택된 지역이면 제거, 아니면 추가 (최대 5개)
      if (filteredAreas.includes(location)) {
        updateLocationSelection({
          selectedAreas: filteredAreas.filter(area => area !== location),
          locationDetails: filteredDetails.filter(detail => detail.displayName !== location)
        })
      } else if (filteredAreas.length < 5) {
        // 간편 선택 지역 법정동 코드 매핑
        const REGION_TO_LEGAL_CODE = {
          '대한민국 전 지역': '0000000000',
          '서울특별시': '1100000000', 
          '부산광역시': '2600000000'
        } as const
        
        const legalCode = REGION_TO_LEGAL_CODE[location as keyof typeof REGION_TO_LEGAL_CODE]
        const quickDetail: LocationDetail = {
          displayName: location,
          displayAddress: location,
          legalCode: legalCode,
          adminCode: legalCode,
          region: { sido: location, sigungu: '', dong: '' },
          coordinates: { x: '0', y: '0' }
        }
        
        updateLocationSelection({
          selectedAreas: [...filteredAreas, location],
          locationDetails: [...filteredDetails, quickDetail]
        })
      }
    } else {
      // 검색을 통한 지역 선택
      // 전국이 선택되어 있으면 제거
      const filteredAreas = selectedAreas.filter(area => area !== '대한민국 전 지역')
      const filteredDetails = locationDetails.filter(detail => detail.displayName !== '대한민국 전 지역')
      
      // 이미 선택된 지역이면 제거, 아니면 추가 (최대 5개)
      if (filteredAreas.includes(location)) {
        updateLocationSelection({
          selectedAreas: filteredAreas.filter(area => area !== location),
          locationDetails: filteredDetails.filter(detail => detail.displayName !== location)
        })
      } else if (filteredAreas.length < 5) {
        updateLocationSelection({
          selectedAreas: [...filteredAreas, location],
          locationDetails: filteredDetails // 상세정보는 handleLocationDetailSelect에서 추가
        })
      }
    }
  }

  const handleLocationDetailSelect = (detail: LocationDetail) => {
    console.log('🏢 [Enterprise Campaign Store] Saving location detail:', detail)

    // Check if this location already exists
    const existingIndex = locationDetails.findIndex(d => d.displayName === detail.displayName)

    let newLocationDetails: LocationDetail[]
    if (existingIndex >= 0) {
      // Update existing detail
      newLocationDetails = [...locationDetails]
      newLocationDetails[existingIndex] = detail
    } else {
      // Add new detail
      newLocationDetails = [...locationDetails, detail]
    }

    updateLocationSelection({
      locationDetails: newLocationDetails
    })

    console.log('✅ [Enterprise Campaign Store] Location details saved:', newLocationDetails.length, 'items')
  }

  const handleLocationRemove = (locationToRemove: string) => {
    const newSelectedAreas = selectedAreas.filter(area => area !== locationToRemove)
    const newLocationDetails = locationDetails.filter(detail => detail.displayName !== locationToRemove)

    updateLocationSelection({
      selectedAreas: newSelectedAreas,
      locationDetails: newLocationDetails
    })
  }

  return (
    <div>
      <SharedLocationSelector
        selectedAreas={selectedAreas}
        onLocationSelect={handleLocationSelect}
        onLocationDetailSelect={handleLocationDetailSelect}
        onLocationRemove={handleLocationRemove}
        showQuickSelect={true}
        allowMultiple={true}
        searchPlaceholder="원하는 지역을 직접 검색해 보세요."
        maxResults={5}
        selectedDisplayStyle="chips"
      />
      {/* 선택 개수 안내 */}
      {selectedAreas.length > 0 && (
        <div className="mt-4 text-sm text-neutral-600">
          {selectedAreas.includes('대한민국 전 지역') ? (
            '전국 선택됨'
          ) : (
            `${selectedAreas.length}/5개 지역 선택됨`
          )}
        </div>
      )}
    </div>
  )
}