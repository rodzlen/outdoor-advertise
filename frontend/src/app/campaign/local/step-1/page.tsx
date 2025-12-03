'use client'

import { useEffect } from 'react'
import { useLocalCampaignStore } from '@/stores/local-campaign-store'
import { AddressInput } from '@/app/campaign/local/_source/components/AddressInput'
import { WizardHeader } from '@/app/campaign/local/_source/components/WizardHeader'
import { WizardNavigation } from '@/app/campaign/local/_source/components/WizardNavigation'

export default function LocalCampaignStep1Page() {
  const { step1, updateStep1, setCurrentStep, resetCampaign, setStepCompleted } =
    useLocalCampaignStore()

  useEffect(() => {
    resetCampaign() // 스토어 데이터 초기화
    setCurrentStep(1)
  }, [setCurrentStep, resetCampaign])

  // 단계 완료 여부 체크
  useEffect(() => {
    setStepCompleted(1, (step1.addresses?.length || 0) > 0)
  }, [step1.addresses, setStepCompleted])

  const handleAddressChange = (
    newAddresses: Array<{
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
    }>
  ) => {
    updateStep1({
      addresses: newAddresses,
      // 하위 호환성을 위한 기존 필드 업데이트
      selectedLocations: newAddresses.map((addr) => addr.address),
      locationDetails: newAddresses.map((addr) => ({
        displayName: addr.address,
        displayAddress: addr.address,
        legalCode: addr.legalCode,
        adminCode: addr.adminCode,
        region: addr.region,
        coordinates: { x: addr.lon, y: addr.lat },
      })),
      searchAddress: newAddresses.map((addr) => addr.address).join(', '),
      selectedLocation: newAddresses.length > 0 ? newAddresses[0].address : null,
      locationDetail:
        newAddresses.length > 0
          ? {
              displayName: newAddresses[0].address,
              displayAddress: newAddresses[0].address,
              legalCode: newAddresses[0].legalCode,
              adminCode: newAddresses[0].adminCode,
              region: newAddresses[0].region,
              coordinates: { x: newAddresses[0].lon, y: newAddresses[0].lat },
            }
          : null,
    })
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex min-h-[calc(100vh-80px-120px)] flex-col items-center justify-center py-8 sm:py-12 md:py-16">
        <div className="w-full max-w-[950px] px-2 sm:px-4 lg:px-8">
          {/* Step Title */}
          <div className="mb-8 text-center sm:mb-10 md:mb-12">
            <h1 className="text-2xl leading-[1.3] font-semibold tracking-tight text-neutral-800 sm:text-xl sm:tracking-[-0.5px] md:text-3xl md:tracking-[-1px]">
              광고할 주소를 알려주세요
            </h1>
          </div>

          {/* Address Input Component */}
          <AddressInput value={step1.addresses || []} onChange={handleAddressChange} />
        </div>
      </main>
      <WizardNavigation />
      {/* Navigation */}
    </div>
  )
}
