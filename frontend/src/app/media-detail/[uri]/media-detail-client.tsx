'use client'

import { useState, useEffect, useMemo } from 'react'
import Image from 'next/image'
import { Plus, Minus } from 'lucide-react'
import type { Media, Location, MediaCategory } from '@/types/entities'
import { useBookmarks } from '@/hooks/use-bookmarks'
import { useAuth } from '@/hooks/use-auth'
import { MediaDetailMap } from './_source/components/MediaDetailMap'
import { ImageGallery } from './_source/components/ImageGallery'
import { MediaInfo } from './_source/components/MediaInfo'
import { DeliveryOptions } from './_source/components/DeliveryOptions'
import { FloatingCTA } from './_source/components/FloatingCTA'
import { DetailModal } from './_source/components/DetailModal'
import { AddCampaignModal } from '@/components/ui/modal-v2/variants/campaign/add-campaign-modal'
import { LoginModal } from '@/components/ui/modal-v2/variants/auth/login-modal'
import { AlertModal } from '@/components/ui/modal-v2'
import { useMediaData } from './_source/hooks/use-media-data'
import { useImageGallery } from './_source/hooks/use-image-gallery'
import { useOptionSelection } from './_source/hooks/use-option-selection'
import { useModalState } from './_source/hooks/use-modal-state'
import { validateImageUrl } from '@/lib/utils/image'
import { transformMediaToDetailData, extractAdditionalLocations } from '@/lib/utils/media'
import { getPeriodLabel, getPeriodStep, getAdjustedMaxPeriodValue, getMinPeriodValue, type PeriodType } from '@/utils/period'

interface MediaDetailClientProps {
  mediaId: string
  category: MediaCategory
  productType?: 'single' | 'package'
}

interface DeliveryOption {
  id: string
  name: string
  description: string
  price: number
  priceUnit: 'day' | 'week' | 'month'
}

interface SubwayMediaOption {
  id: string
  name: string // "B1", "B2", "B3" 등
  location: string // "대합실", "승강장", "환승통로" 등
  price: number
  priceUnit: 'day' | 'week' | 'month'
}

export default function MediaDetailClient({ mediaId, category, productType = 'single' }: MediaDetailClientProps) {
  // ⚠️ 모든 Hook은 조건문 이전에 선언해야 함
  const { toggleBookmark } = useBookmarks()
  const { isAuthenticated } = useAuth()

  // API 데이터 가져오기 및 변환 (카테고리별로 적절한 API 호출)
  const { media, isLoading, error } = useMediaData(mediaId, category, productType)

  // 옵션 선택 관리
  const { selectedOption, selectedSubwayOptions, setSelectedOption, toggleSubwayOption } =
    useOptionSelection(media?.deliveryOptions)

  // 모달 상태 관리
  const { modalStates, openModal, closeModal } = useModalState()

  // State 선언 (모든 Hook을 먼저 선언)
  const [duration, setDuration] = useState(media?.periodValue || 1)
  const [isMapExpanded, setIsMapExpanded] = useState(false)
  const [isBookmarked, setIsBookmarked] = useState(false)
  // 버스정류장별 선택된 옵션 관리 (정류장 코드별로 독립적 선택)
  const [selectedBusStopOptions, setSelectedBusStopOptions] = useState<Record<number, number>>({})

  // 북마크 상태 동기화
  useEffect(() => {
    if (media?.isBookmarked !== undefined) {
      setIsBookmarked(media.isBookmarked)
    }
  }, [media?.isBookmarked])

  // media 데이터 로드 시 duration 초기화
  useEffect(() => {
    if (media?.periodValue) {
      setDuration(media.periodValue)
    }
  }, [media?.periodValue])

  // 이미지 갤러리 관리 - displayImages 길이를 직접 계산해서 Hook 안정성 확보
  const imageCount =
    media?.images && media.images.length > 0
      ? media.images.filter(validateImageUrl).length
      : media?.imageUrl && validateImageUrl(media.imageUrl)
        ? 1
        : 0

  const { currentImageIndex, handlePrevious, handleNext } = useImageGallery(imageCount)

  // MediaDetailMap용 데이터 변환 - useMemo로 최적화
  const mediaDetailData = useMemo(() => {
    return media ? transformMediaToDetailData(media) : null
  }, [media?.id, media?.name, media?.location?.address, media?.location?.lat, media?.location?.lng, media?.price, media?.exposureInfo, media?.images])

  const additionalLocations = useMemo(() => {
    return media ? extractAdditionalLocations(media) : []
  }, [media?.mediaOptions])

  // 버스정류장에서 선택된 옵션들 수집 (Hook이므로 조건문 이전에 위치)
  const selectedBusStopOptionsList = useMemo(() => {
    if (!media || category !== 'busStop' || productType !== 'single') return []
    
    const selectedOptions: any[] = []
    Object.entries(selectedBusStopOptions).forEach(([busStopCode, optionId]) => {
      // media.options에서 해당 정류장과 옵션 찾기
      const group = (media.options as any[])?.find((g: any) => g.bus_stop_code === Number(busStopCode))
      if (group) {
        const option = group.options?.find((opt: any) => opt.option_id === optionId)
        if (option) {
          selectedOptions.push({
            id: String(option.option_id),
            name: `${option.transmission_second}초`,
            description: `${group.bus_stop_name} - 1일 ${option.transmission_per_day}회`,
            price: option.price,
            priceUnit: 'month' as const,
            busStopCode: group.bus_stop_code,
            busStopName: group.bus_stop_name
          })
        }
      }
    })
    return selectedOptions
  }, [media?.options, selectedBusStopOptions, category, productType])

  // 로딩 상태 - 스켈레톤
  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        {/* Main Content Skeleton */}
        <main className="mx-auto max-w-full py-4 sm:py-6 lg:py-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:gap-8 xl:gap-12 animate-pulse">
            {/* Left Column - Image Gallery & Map Skeleton */}
            <div className="w-full lg:w-1/2 space-y-6">
              {/* Image Gallery Skeleton */}
              <div className="relative aspect-square w-full rounded-lg bg-gray-200 sm:rounded-xl lg:rounded-[24px]"></div>
              
              {/* Map Skeleton */}
              <div className="relative h-[280px] w-full rounded-lg bg-gray-200 sm:h-[350px] sm:rounded-xl lg:h-[400px] lg:rounded-[24px] xl:h-[450px]"></div>
            </div>

            {/* Right Column - Media Info Skeleton */}
            <div className="mb-10 w-full lg:w-1/2 lg:pl-8 xl:pl-12 space-y-6">
              {/* Header Info Skeleton */}
              <div className="space-y-4">
                <div className="h-8 w-3/4 rounded bg-gray-200"></div>
                <div className="h-5 w-1/2 rounded bg-gray-200"></div>
                <div className="h-6 w-1/3 rounded bg-gray-200"></div>
                
                {/* Action Buttons Skeleton */}
                <div className="flex items-center gap-3 pt-4">
                  <div className="h-10 w-20 rounded-full bg-gray-200"></div>
                  <div className="h-10 w-20 rounded-full bg-gray-200"></div>
                  <div className="h-10 w-24 rounded-full bg-gray-200"></div>
                </div>
              </div>

              {/* Delivery Options Skeleton */}
              <div className="border-t-1 border-neutral-200 pt-7 space-y-4">
                <div className="h-5 w-32 rounded bg-gray-200"></div>
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-14 w-full rounded-full bg-gray-200"></div>
                  ))}
                </div>
              </div>

              {/* Duration Selection Skeleton */}
              <div className="space-y-4">
                <div className="h-5 w-16 rounded bg-gray-200"></div>
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full bg-gray-200"></div>
                  <div className="h-5 w-16 rounded bg-gray-200"></div>
                  <div className="h-10 w-10 rounded-full bg-gray-200"></div>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Floating CTA Skeleton */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-neutral-200 p-4">
          <div className="mx-auto max-w-screen-xl flex items-center justify-between">
            <div className="space-y-1">
              <div className="h-4 w-16 rounded bg-gray-200"></div>
              <div className="h-6 w-24 rounded bg-gray-200"></div>
            </div>
            <div className="h-12 w-32 rounded-full bg-gray-200"></div>
          </div>
        </div>
      </div>
    )
  }

  // 에러 상태
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="text-center">
          <div className="mb-2 text-lg text-red-600">데이터를 불러오는데 실패했습니다</div>
          <div className="text-sm text-neutral-500">{error.message}</div>
        </div>
      </div>
    )
  }

  // API 데이터가 없는 경우
  if (!media) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="text-center">
          <div className="text-lg text-neutral-600">매체 정보를 찾을 수 없습니다</div>
        </div>
      </div>
    )
  }

  // selectedOption이 아직 null일 경우 임시로 첫 번째 옵션 사용
  const currentOption = selectedOption || (media.deliveryOptions?.[0] ?? null)

  // 실제 매체 이미지 사용 - 유효한 URL만 필터링
  const images =
    media.images && media.images.length > 0
      ? media.images.filter(validateImageUrl)
      : media.imageUrl && validateImageUrl(media.imageUrl)
        ? [media.imageUrl]
        : []

  // 이미지가 하나도 없으면 회색 박스 표시 (placeholder 이미지 없음)
  const displayImages = images.length > 0 ? images : []

  // API에서 받은 데이터 사용
  const deliveryOptions = media.deliveryOptions ?? []
  const subwayOptions: SubwayMediaOption[] = [] // 전광판은 지하철 옵션이 없음

  // 매체 타입에 따른 옵션 선택
  const isSubway = false // 전광판은 항상 false
  
  // 옵션 타입 결정 (버스정류장 단일 매체인지 확인)
  const isBusStopSingle = category === 'busStop' && productType === 'single'
  const optionType = isBusStopSingle ? 'busStop' : isSubway ? 'subway' : 'delivery'
  
  // 버스정류장 데이터 변환 (API 응답의 options 배열을 BusStopGroup 형태로 변환)
  const busStopGroups = isBusStopSingle && media?.options ? media.options : []
  
  // 디버깅: 버스정류장 데이터 확인
  console.log('버스정류장 디버깅:', {
    isBusStopSingle,
    category,
    productType,
    optionType,
    mediaOptions: (media as any).options,
    busStopGroups,
    mediaData: media
  })

  // 총 가격 계산 - 지하철/버스정류장은 선택된 모든 옵션의 합계, 다른 매체는 기존 방식
  const totalPrice = isSubway
    ? selectedSubwayOptions.reduce((sum, opt) => sum + opt.price, 0) * duration
    : (category === 'busStop' && productType === 'single')
      ? selectedBusStopOptionsList.reduce((sum, opt) => sum + opt.price, 0) * duration
      : (currentOption?.price ?? 0) * duration

  // 매체의 기간 설정값들
  const periodStep = media?.periodType ? getPeriodStep(media.periodType as PeriodType) : 1
  const maxDuration = media?.periodType 
    ? getAdjustedMaxPeriodValue(media.periodType as PeriodType) 
    : 12
  const periodLabel = media?.periodType ? getPeriodLabel(media.periodType as PeriodType) : '개월'
  const minDuration = media?.periodValue ? getMinPeriodValue(media.periodValue) : 1

  const handleIncreaseDuration = () => {
    const nextValue = duration + periodStep
    if (nextValue <= maxDuration) {
      setDuration(nextValue)
    }
  }

  const handleDecreaseDuration = () => {
    const nextValue = duration - periodStep
    if (nextValue >= minDuration) {
      setDuration(nextValue)
    }
  }

  const handleShare = () => {
    openModal('share')
  }

  const handleToggleBookmark = () => {
    if (!media) return
    
    // 즉시 UI 업데이트
    setIsBookmarked(!isBookmarked)
    
    // API 호출
    toggleBookmark(media)
  }

  // 버스정류장 옵션 토글 핸들러 (정류장별 독립적 선택/해제)
  const handleSelectBusStopOption = (optionId: number, option: any, groupInfo: { code: number, name: string }) => {
    setSelectedBusStopOptions(prev => {
      const currentSelected = prev[groupInfo.code]
      
      if (currentSelected === optionId) {
        // 같은 옵션 다시 클릭 → 선택 해제
        const newState = { ...prev }
        delete newState[groupInfo.code]
        console.log('버스정류장 옵션 해제:', { 
          busStopCode: groupInfo.code, 
          optionId, 
          groupInfo 
        })
        return newState
      } else {
        // 다른 옵션 클릭 → 새로운 옵션으로 교체
        console.log('버스정류장 옵션 선택:', { 
          busStopCode: groupInfo.code, 
          optionId, 
          option, 
          groupInfo 
        })
        return {
          ...prev,
          [groupInfo.code]: optionId // 해당 정류장 코드에 옵션 ID 저장
        }
      }
    })
  }

  const handleAddToCampaign = () => {
    // 지하철 매체 체크
    if (isSubway && selectedSubwayOptions.length === 0) {
      alert('최소 하나 이상의 매체를 선택해주세요.')
      return
    }

    // 버스정류장 매체 체크
    if (category === 'busStop' && productType === 'single' && Object.keys(selectedBusStopOptions).length === 0) {
      alert('최소 하나 이상의 정류장 옵션을 선택해주세요.')
      return
    }

    // 로그인 체크
    if (!isAuthenticated) {
      openModal('login')
      return
    }

    openModal('campaign')
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Main Content */}
      <main className="mx-auto max-w-full py-4 sm:py-6 lg:py-8">
        {/* 지도 확장 시 GNB 아래부터 화면 하단까지 */}
        {isMapExpanded && !isSubway && mediaDetailData ? (
          <div className="fixed top-20 right-0 bottom-0 left-0 z-[9999] bg-white p-4">
            <MediaDetailMap
              media={mediaDetailData}
              className="h-full w-full"
              isExpanded={isMapExpanded}
              onExpandChange={setIsMapExpanded}
              additionalLocations={additionalLocations}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-6 lg:flex-row lg:gap-8 xl:gap-12">
            {/* Left Column - Image Gallery & Map - 50% on desktop */}
            <div className="w-full lg:w-1/2">
              {/* Image Gallery */}
              <ImageGallery
                images={displayImages}
                currentIndex={currentImageIndex}
                onPrevious={handlePrevious}
                onNext={handleNext}
                mediaName={media?.name ?? ''}
              />

              {/* Map Section or Subway Floor Plan */}
              {isSubway ? (
                // Subway Floor Plan for subway media
                <div className="relative flex h-[280px] w-full items-center justify-center overflow-hidden rounded-lg bg-gray-100 sm:h-[350px] sm:rounded-xl lg:h-[400px] lg:rounded-[24px] xl:h-[450px]">
                  <Image
                    src="/image/지하철-평면도-1.png"
                    alt={`${media?.name ?? ''} 지하철 평면도`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 50vw"
                    className="object-contain"
                    priority
                  />
                </div>
              ) : mediaDetailData ? (
                // Map for other media types
                <div className="h-[280px] w-full sm:h-[350px] lg:h-[400px] xl:h-[450px]">
                  <MediaDetailMap
                    media={mediaDetailData}
                    className="h-full w-full"
                    isExpanded={isMapExpanded}
                    onExpandChange={setIsMapExpanded}
                    additionalLocations={additionalLocations}
                  />
                </div>
              ) : (
                // Fallback when no map data
                <div className="h-[280px] w-full sm:h-[350px] lg:h-[400px] xl:h-[450px] bg-gray-100 rounded-lg flex items-center justify-center">
                  <span className="text-gray-500">지도 정보를 불러올 수 없습니다</span>
                </div>
              )}
            </div>

            {/* Right Column - Media Info - 50% on desktop */}
            <div className="mb-10 w-full lg:w-1/2 lg:pl-8 xl:pl-12">
              <MediaInfo
                media={media}
                isBookmarked={isBookmarked}
                onToggleBookmark={handleToggleBookmark}
                onShare={handleShare}
                onShowDetail={() => openModal('detail')}
              />

              <DeliveryOptions
                optionType={optionType}
                deliveryOptions={deliveryOptions}
                subwayOptions={subwayOptions}
                busStopGroups={busStopGroups}
                selectedOption={selectedOption}
                selectedSubwayOptions={selectedSubwayOptions}
                selectedBusStopOptions={selectedBusStopOptions}
                onSelectOption={setSelectedOption}
                onToggleSubwayOption={toggleSubwayOption}
                onSelectBusStopOption={handleSelectBusStopOption}
                periodType={media?.periodType}
              />

              {/* Duration Selection */}
              <div className="mb-6 sm:mb-8">
                <h3 className="mb-3 text-sm text-neutral-800 sm:mb-4 sm:text-base">기간</h3>
                <div className="flex items-center gap-4">
                  <button
                    onClick={handleDecreaseDuration}
                    disabled={duration <= minDuration}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="text-sm text-neutral-800">{duration}{periodLabel}</span>
                  <button
                    onClick={handleIncreaseDuration}
                    disabled={duration >= maxDuration}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <FloatingCTA totalPrice={totalPrice} onAddToCampaign={handleAddToCampaign} />

      <DetailModal isOpen={modalStates.detail} onClose={() => closeModal('detail')} />

      {/* Share Modal */}
      <AlertModal
        open={modalStates.share}
        onClose={() => closeModal('share')}
        title="공유하기"
        message="URL이 클립보드에 복사되었습니다."
        buttonText="확인"
        onConfirm={() => {
          navigator.clipboard.writeText(window.location.href)
        }}
      />

      {/* Add Campaign Modal */}
      <AddCampaignModal
        open={modalStates.campaign}
        onClose={() => closeModal('campaign')}
        mediaData={{
          mediaId: media?.id ?? '',
          mediaName: media?.name ?? '',
          optionIds: isSubway
            ? selectedSubwayOptions.map((o) => o.id)
            : (category === 'busStop' && productType === 'single')
              ? selectedBusStopOptionsList.map((o) => o.id)
              : currentOption
                ? [currentOption.id]
                : [],
          options: isSubway 
            ? selectedSubwayOptions 
            : (category === 'busStop' && productType === 'single')
              ? selectedBusStopOptionsList
              : currentOption 
                ? [currentOption] 
                : [],
          duration,
          totalPrice,
          periodType: media?.periodType,
        }}
      />

      {/* Login Modal */}
      <LoginModal
        isOpen={modalStates.login}
        onClose={() => closeModal('login')}
        onSuccess={() => {
          closeModal('login')
          // 로그인 성공 후 페이지를 새로고침하여 인증 상태를 업데이트
          window.location.reload()
        }}
      />
    </div>
  )
}
