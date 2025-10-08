'use client'

import { useEffect } from 'react'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { LocationSelector as SharedLocationSelector } from '@/components/shared/location-selector'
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
    // For quick select options (대한민국 전 지역, 서울특별시, 부산광역시)
    // Replace all previous selections
    if (['대한민국 전 지역', '서울특별시', '부산광역시'].includes(location)) {
      updateLocationSelection({
        selectedAreas: [location],
        locationDetails: [] // Clear details for quick select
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
        // Add to existing search selections
        const newSelectedAreas = [...selectedAreas, location]
        updateLocationSelection({
          selectedAreas: newSelectedAreas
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
      onLocationSelect={handleLocationSelect}
      onLocationDetailSelect={handleLocationDetailSelect}
      onLocationRemove={handleLocationRemove}
      showQuickSelect={true}
      allowMultiple={true}
      searchPlaceholder="원하는 지역을 직접 검색해 보세요."
      maxResults={5}
      selectedDisplayStyle="chips"
    />
  )
}