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
    // 대한민국 전 지역 선택 시 특별한 법정동 코드 설정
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
      updateLocationSelection({
        selectedAreas: [location],
        locationDetails: [] // 시도 단위는 상세정보 없음
      })
    } else {
      // For search selections
      // If current selection is a quick select option, replace it with the new search selection
      // Otherwise, add to existing selections
      const isCurrentlyQuickSelect = selectedAreas.length === 1 &&
        ['대한민국 전 지역', '서울특별시', '부산광역시'].includes(selectedAreas[0])

      if (isCurrentlyQuickSelect) {
        // Replace quick select with new search selection
        updateLocationSelection({
          selectedAreas: [location],
          locationDetails: [] // Will be added by handleLocationDetailSelect
        })
      } else {
        // 검색으로 선택한 지역은 기존 선택을 대체 (하나만 선택 가능)
        updateLocationSelection({
          selectedAreas: [location],
          locationDetails: [] // 새 지역 선택 시 상세정보 초기화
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
    <SharedLocationSelector
      selectedAreas={selectedAreas}
      selectedLocation={selectedAreas.length > 0 ? selectedAreas[0] : null}
      onLocationSelect={handleLocationSelect}
      onLocationDetailSelect={handleLocationDetailSelect}
      onLocationRemove={handleLocationRemove}
      showQuickSelect={true}
      allowMultiple={false}
      searchPlaceholder="원하는 지역을 직접 검색해 보세요."
      maxResults={5}
      selectedDisplayStyle="chips"
    />
  )
}