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
      <main className="flex min-h-[calc(100vh-80px-120px)] flex-col items-center justify-center py-8">
        <div className="w-full max-w-[950px] px-4 sm:px-6 lg:px-8">
          {/* 타이틀 */}
          <h1 className="mb-6 text-center text-2xl leading-tight font-semibold tracking-tight text-neutral-800 sm:mb-8 sm:text-3xl sm:leading-snug sm:tracking-[-0.5px] md:mb-10 md:text-4xl lg:mb-12 lg:text-[40px] lg:leading-[1.3] lg:tracking-[-1px]">
            광고할 주소를 알려주세요
          </h1>

          {/* 설명 텍스트 */}
          <p className="mb-4 text-sm font-semibold text-neutral-800 sm:mb-5 sm:text-base lg:mb-6">
            원하는 지역을 입력해 주세요.
          </p>

          {/* AddressInput 컴포넌트 사용 */}
          <div>
            <AddressInput value={step1.addresses || []} onChange={handleAddressChange} />
          </div>
        </div>
      </main>

      {/* Navigation */}
      <WizardNavigation />
    </div>
  )
}
