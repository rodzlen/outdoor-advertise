'use client'

import { useEffect } from 'react'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { AddressInput } from './AddressInput'

// Enterprise campaigns now use AddressInput instead of LocationSelector
export function LocationSelector() {
  const {
    addresses,
    setAddresses,
    setStepCompleted,
  } = useEnterpriseCampaignWizardStore()

  // Mark step 1 as completed when addresses are added
  useEffect(() => {
    setStepCompleted(1, addresses.length > 0)
  }, [addresses.length, setStepCompleted])

  const handleAddressChange = (newAddresses: Array<{
    id: string
    address: string
    lat: string
    lon: string
    legalCode: string
    adminCode: string
    region: {
      sido: string
      sigungu: string
      dong: string
    }
  }>) => {
    // Pass the full address objects to the store
    setAddresses(newAddresses)
  }

  return (
    <div>
      <AddressInput
        value={addresses}
        onChange={handleAddressChange}
        maxAddresses={5}
      />
    </div>
  )
}