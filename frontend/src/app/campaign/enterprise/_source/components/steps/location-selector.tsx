'use client'

import { useEffect } from 'react'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { LocationSelector as SharedLocationSelector } from '@/components/shared/location-selector'

// Keep original component for backward compatibility
// This is now a wrapper around the shared LocationSelector
export function LocationSelector() {
  const {
    currentCampaign,
    updateLocationSelection,
    setStepCompleted,
  } = useEnterpriseCampaignWizardStore()

  const selectedAreas = currentCampaign.locationSelection?.selectedAreas || []

  // Mark step 1 as completed when areas are selected
  useEffect(() => {
    setStepCompleted(1, selectedAreas.length > 0)
  }, [selectedAreas.length, setStepCompleted])

  const handleLocationSelect = (location: string) => {
    // For quick select options (대한민국 전 지역, 서울특별시, 부산광역시)
    // Replace all previous selections
    if (['대한민국 전 지역', '서울특별시', '부산광역시'].includes(location)) {
      updateLocationSelection({
        selectedAreas: [location]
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
          selectedAreas: [location]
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

  const handleLocationRemove = (locationToRemove: string) => {
    const newSelectedAreas = selectedAreas.filter(area => area !== locationToRemove)
    updateLocationSelection({
      selectedAreas: newSelectedAreas
    })
  }

  return (
    <SharedLocationSelector
      selectedAreas={selectedAreas}
      onLocationSelect={handleLocationSelect}
      onLocationRemove={handleLocationRemove}
      showQuickSelect={true}
      allowMultiple={true}
      searchPlaceholder="원하는 지역을 직접 검색해 보세요."
      maxResults={5}
      selectedDisplayStyle="chips"
    />
  )
}