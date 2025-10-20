'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { Plus, Minus } from 'lucide-react'
import type { Media, Location } from '@/types/entities'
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
import { useV1MediasBillboardRetrieveQuery } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'

interface MediaDetailClientProps {
  mediaId: string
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
  name: string  // "B1", "B2", "B3" 등
  location: string  // "대합실", "승강장", "환승통로" 등
  price: number
  priceUnit: 'day' | 'week' | 'month'
}

export default function MediaDetailClient({ mediaId }: MediaDetailClientProps) {
  // ⚠️ 모든 Hook은 조건문 이전에 선언해야 함
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const { isAuthenticated } = useAuth()

  // API 호출
  const { data: apiData, isLoading, error } = useV1MediasBillboardRetrieveQuery({
    variables: { id: Number(mediaId) },
    options: {
      enabled: !!mediaId,
    }
  })

  // State 선언 (모든 Hook을 먼저 선언)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState<DeliveryOption | null>(null)
  const [selectedSubwayOptions, setSelectedSubwayOptions] = useState<SubwayMediaOption[]>([])
  const [duration, setDuration] = useState(1)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [showCampaignModal, setShowCampaignModal] = useState(false)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [isMapExpanded, setIsMapExpanded] = useState(false)

  // 초기 옵션 설정 - useEffect로 무한 루프 방지
  useEffect(() => {
    if (!selectedOption && apiData && apiData.option.length > 0) {
      setSelectedOption({
        id: String(apiData.option[0].option_id),
        name: `${apiData.option[0].transmission_second}초`,
        description: `1일 ${apiData.option[0].transmission_per_day}회`,
        price: apiData.option[0].price,
        priceUnit: 'month' as const,
      })
    }
  }, [selectedOption, apiData])

  // 로딩 상태
  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg text-neutral-600">로딩 중...</div>
        </div>
      </div>
    )
  }

  // 에러 상태
  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg text-red-600 mb-2">데이터를 불러오는데 실패했습니다</div>
          <div className="text-sm text-neutral-500">{error.message}</div>
        </div>
      </div>
    )
  }

  // API 데이터가 없는 경우
  if (!apiData) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg text-neutral-600">매체 정보를 찾을 수 없습니다</div>
        </div>
      </div>
    )
  }

  // API 데이터를 Media 타입으로 변환
  const media = {
    id: String(apiData.billboardad.media_id),
    name: apiData.billboardad.name,
    category: 'billboard' as const,
    location: {
      address: apiData.billboardad.address,
      lat: apiData.billboardad.lat || 0,
      lng: apiData.billboardad.lon || 0,
    },
    price: apiData.option[0]?.price || 0,
    priceUnit: 'month' as const,
    imageUrl: apiData.billboardad.image_url?.[0] || undefined,
    exposureInfo: `1일 ${apiData.option[0]?.transmission_per_day || 0}회`,
    availability: 'available' as const,
    specifications: {
      width: apiData.billboardad.width,
      height: apiData.billboardad.height,
      type: apiData.billboardad.type,
    },
    // 추가 필드
    images: apiData.billboardad.image_url?.filter((url): url is string => url !== null && url !== '') || [],
    description: apiData.billboardad.description,
    deliveryOptions: apiData.option.map(opt => ({
      id: String(opt.option_id),
      name: `${opt.transmission_second}초`,
      description: `1일 ${opt.transmission_per_day}회`,
      price: opt.price,
      priceUnit: 'month' as const,
    })),
    mediaOptions: undefined, // 전광판은 지하철 옵션이 없음
  }

  // selectedOption이 아직 null일 경우 임시로 첫 번째 옵션 사용
  const currentOption = selectedOption || media.deliveryOptions[0]

  // 실제 매체 이미지 사용 - 유효한 URL만 필터링
  const validateImageUrl = (url: string | undefined): boolean => {
    if (!url || url.trim() === '') return false
    // 상대 경로는 허용
    if (url.startsWith('/')) return true
    // 절대 URL 검증
    try {
      new URL(url)
      return true
    } catch {
      return false
    }
  }

  const images = media.images && media.images.length > 0
    ? media.images.filter(validateImageUrl)
    : media.imageUrl && validateImageUrl(media.imageUrl)
      ? [media.imageUrl]
      : []

  // 이미지가 하나도 없으면 회색 박스 표시 (placeholder 이미지 없음)
  const displayImages = images.length > 0 ? images : []

  // API에서 받은 데이터 사용
  const deliveryOptions = media.deliveryOptions
  const subwayOptions: SubwayMediaOption[] = [] // 전광판은 지하철 옵션이 없음

  // 매체 타입에 따른 옵션 선택
  const isSubway = false // 전광판은 항상 false

  const formatPrice = (price: number) => {
    if (price >= 100000000) {
      const eok = Math.floor(price / 100000000)
      const cheon = Math.floor((price % 100000000) / 10000000)
      return eok > 0 && cheon > 0 ? `${eok}억 ${cheon}천만` : eok > 0 ? `${eok}억` : `${cheon}천만`
    } else if (price >= 10000000) {
      return `${Math.floor(price / 10000000)}천만`
    } else if (price >= 10000) {
      return `${Math.floor(price / 10000)}만`
    }
    return price.toLocaleString()
  }

  // 총 가격 계산 - 지하철은 선택된 모든 옵션의 합계, 다른 매체는 기존 방식
  const totalPrice = isSubway
    ? selectedSubwayOptions.reduce((sum, opt) => sum + opt.price, 0) * duration
    : currentOption.price * duration

  const handlePrevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? displayImages.length - 1 : prev - 1))
  }

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev === displayImages.length - 1 ? 0 : prev + 1))
  }

  const handleIncreaseDuration = () => {
    if (duration < 12) {
      setDuration(duration + 1)
    }
  }

  const handleDecreaseDuration = () => {
    if (duration > 1) {
      setDuration(duration - 1)
    }
  }

  const handleShare = () => {
    setShowShareModal(true)
  }

  const handleAddToCampaign = () => {
    if (isSubway && selectedSubwayOptions.length === 0) {
      alert('최소 하나 이상의 매체를 선택해주세요.')
      return
    }

    // 로그인 체크
    if (!isAuthenticated) {
      setShowLoginModal(true)
      return
    }

    setShowCampaignModal(true)
  }

  // 지하철 옵션 토글 함수
  const toggleSubwayOption = (option: SubwayMediaOption) => {
    setSelectedSubwayOptions(prev => {
      const exists = prev.find(o => o.id === option.id)
      if (exists) {
        return prev.filter(o => o.id !== option.id)
      } else {
        return [...prev, option]
      }
    })
  }

  // MediaDetailMap용 데이터 변환
  const mediaDetailData = {
    media_id: Number(media.id),
    name: media.name,
    address: media.location.address,
    latitude: media.location.lat,
    longitude: media.location.lng,
    media_types: [{ name: media.category }],
    daily_impressions: media.exposureInfo ? parseInt(media.exposureInfo.match(/\d+/)?.[0] || '0') * 100 : undefined,
    price: media.price,
    images: media.imageUrl ? [{ image_url: media.imageUrl }] : []
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Main Content */}
      <main className="py-4 sm:py-6 lg:py-8 max-w-full mx-auto">
        {/* 지도 확장 시 GNB 아래부터 화면 하단까지 */}
        {isMapExpanded && !isSubway ? (
          <div className="fixed top-20 left-0 right-0 bottom-0 z-[9999] bg-white p-4">
            <MediaDetailMap
              media={mediaDetailData}
              className="w-full h-full"
              isExpanded={isMapExpanded}
              onExpandChange={setIsMapExpanded}
            />
          </div>
        ) : (
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 xl:gap-12">
          {/* Left Column - Image Gallery & Map - 50% on desktop */}
          <div className="w-full lg:w-1/2">
            {/* Image Gallery */}
            <ImageGallery
              images={displayImages}
              currentIndex={currentImageIndex}
              onPrevious={handlePrevImage}
              onNext={handleNextImage}
              mediaName={media.name}
            />

            {/* Map Section or Subway Floor Plan */}
            {isSubway ? (
              // Subway Floor Plan for subway media
              <div className="w-full h-[280px] sm:h-[350px] lg:h-[400px] xl:h-[450px] rounded-lg sm:rounded-xl lg:rounded-[24px] overflow-hidden bg-gray-100 flex items-center justify-center relative">
                <Image
                  src="/image/지하철-평면도-1.png"
                  alt={`${media.name} 지하철 평면도`}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 50vw"
                  className="object-contain"
                  priority
                />
              </div>
            ) : (
              // Map for other media types
              <div className="w-full h-[280px] sm:h-[350px] lg:h-[400px] xl:h-[450px]">
                <MediaDetailMap
                  media={mediaDetailData}
                  className="w-full h-full"
                  isExpanded={isMapExpanded}
                  onExpandChange={setIsMapExpanded}
                />
              </div>
            )}
          </div>

          {/* Right Column - Media Info - 50% on desktop */}
          <div className="w-full lg:w-1/2 lg:pl-8 xl:pl-12 mb-10">
            <MediaInfo
              media={media}
              isBookmarked={isBookmarked(media.id)}
              onToggleBookmark={() => toggleBookmark(media)}
              onShare={handleShare}
              onShowDetail={() => setShowDetailModal(true)}
            />

            <DeliveryOptions
              isSubway={isSubway}
              deliveryOptions={deliveryOptions}
              subwayOptions={subwayOptions}
              selectedOption={selectedOption}
              selectedSubwayOptions={selectedSubwayOptions}
              onSelectOption={setSelectedOption}
              onToggleSubwayOption={toggleSubwayOption}
              formatPrice={formatPrice}
            />

            {/* Duration Selection */}
            <div className="mb-6 sm:mb-8">
              <h3 className="text-sm sm:text-base text-neutral-800 mb-3 sm:mb-4">기간</h3>
              <div className="flex items-center gap-4">
                <button
                  onClick={handleDecreaseDuration}
                  disabled={duration <= 1}
                  className="w-10 h-10 rounded-full border border-neutral-200 flex items-center justify-center hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-sm text-neutral-800">{duration}개월</span>
                <button
                  onClick={handleIncreaseDuration}
                  disabled={duration >= 12}
                  className="w-10 h-10 rounded-full border border-neutral-200 flex items-center justify-center hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        )}
      </main>

      <FloatingCTA
        totalPrice={totalPrice}
        onAddToCampaign={handleAddToCampaign}
        formatPrice={formatPrice}
      />

      <DetailModal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} />

      {/* Share Modal */}
      <AlertModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        title="공유하기"
        message="URL이 클립보드에 복사되었습니다."
        buttonText="확인"
        onConfirm={() => {
          navigator.clipboard.writeText(window.location.href)
        }}
      />

      {/* Add Campaign Modal */}
      <AddCampaignModal
        open={showCampaignModal}
        onClose={() => setShowCampaignModal(false)}
        mediaData={{
          mediaId: media.id,
          mediaName: media.name,
          optionIds: isSubway ? selectedSubwayOptions.map(o => o.id) : [currentOption.id],
          options: isSubway ? selectedSubwayOptions : [currentOption],
          duration,
          totalPrice
        }}
      />

      {/* Login Modal */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={() => {
          setShowLoginModal(false)
          // 로그인 성공 후 페이지를 새로고침하여 인증 상태를 업데이트
          window.location.reload()
        }}
      />
    </div>
  )
}