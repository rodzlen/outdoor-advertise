'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Bookmark, Share2, Plus, Minus, X } from 'lucide-react'
import type { Media, Location } from '@/types/entities'
import { useBookmarks } from '@/hooks/use-bookmarks'
import { useAuth } from '@/hooks/use-auth'
import { MediaDetailMap } from '@/domains/media/components/media-detail-map'
import { AddCampaignModal } from '@/components/ui/modal-v2/variants/campaign/add-campaign-modal'
import { LoginModal } from '@/components/ui/modal-v2/variants/auth/login-modal'
import { AlertModal } from '@/components/ui/modal-v2'

interface MediaDetailClientProps {
  media: Media & {
    images?: string[]
    deliveryOptions?: DeliveryOption[]
    mediaOptions?: SubwayMediaOption[]  // 지하철용 매체 옵션
    description?: string
    detailInfo?: string
  }
  locations: Location[]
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

// Mock delivery options - 실제로는 API에서 받아옴
const mockDeliveryOptions: DeliveryOption[] = [
  { id: '1', name: '30초', description: '1일 70회', price: 180000000, priceUnit: 'month' },
  { id: '2', name: '20초', description: '1일 100회', price: 150000000, priceUnit: 'month' },
  { id: '3', name: '15초', description: '1일 130회', price: 120000000, priceUnit: 'month' },
]

// Mock subway media options - 지하철 매체 옵션
const mockSubwayOptions: SubwayMediaOption[] = [
  { id: '1', name: 'B1', location: '대합실 벽면', price: 50000000, priceUnit: 'month' },
  { id: '2', name: 'B2', location: '승강장 스크린도어', price: 80000000, priceUnit: 'month' },
  { id: '3', name: 'B3', location: '환승통로 전광판', price: 100000000, priceUnit: 'month' },
  { id: '4', name: 'B4', location: '에스컬레이터 벽면', price: 60000000, priceUnit: 'month' },
  { id: '5', name: 'B5', location: '출입구 디지털 사이니지', price: 120000000, priceUnit: 'month' },
]

// Mock images - 실제로는 media.images에서 받아옴
// Picsum 서비스 사용 (더 안정적이고 다양한 이미지 제공)
const mockImages = [
  'https://picsum.photos/1200/700?random=1',
  'https://picsum.photos/1200/700?random=2',
  'https://picsum.photos/1200/700?random=3',
  'https://picsum.photos/1200/700?random=4',
  'https://picsum.photos/1200/700?random=5',
]

export default function MediaDetailClient({ media }: MediaDetailClientProps) {
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const { isAuthenticated } = useAuth()

  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState<DeliveryOption | SubwayMediaOption>(
    media.category === 'subway' ? mockSubwayOptions[0] : mockDeliveryOptions[0]
  )
  const [selectedSubwayOptions, setSelectedSubwayOptions] = useState<SubwayMediaOption[]>([]) // 지하철 다중 선택
  const [duration, setDuration] = useState(1)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [showCampaignModal, setShowCampaignModal] = useState(false)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [isMapExpanded, setIsMapExpanded] = useState(false) // 지도 확장 상태

  // 실제 매체 이미지가 있으면 사용, 없으면 자동 생성된 다양한 이미지 사용
  const images = media.images || (media.imageUrl
    ? [
        media.imageUrl,
        `/image/광고예제-2.png`,
        `/image/광고예제-3.png`,
        `https://picsum.photos/1200/700?random=${media.id}1`,
        `https://picsum.photos/1200/700?random=${media.id}2`,
      ]
    : mockImages)
  // mockDB에서 받은 데이터를 우선 사용, 없을 경우에만 기본값 사용
  const deliveryOptions = media.deliveryOptions && media.deliveryOptions.length > 0 ? media.deliveryOptions : mockDeliveryOptions
  const subwayOptions = media.mediaOptions && media.mediaOptions.length > 0 ? media.mediaOptions : mockSubwayOptions

  // 매체 타입에 따른 옵션 선택
  const isSubway = media.category === 'subway'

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
    : selectedOption.price * duration

  const handlePrevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1))
  }

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1))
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
              <div className="relative w-full aspect-[16/9] sm:aspect-[16/10] lg:aspect-[16/9] rounded-lg sm:rounded-xl lg:rounded-[24px] overflow-hidden bg-gray-100 mb-4 sm:mb-6 lg:mb-8">
              <Image
                src={images[currentImageIndex] || '/images/placeholder.jpg'}
                alt={`${media.name} - Image ${currentImageIndex + 1}`}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 50vw"
                className="object-contain"
                priority
                onError={(e) => {
                  // 이미지 로드 실패 시 대체 이미지 사용
                  const target = e.target as HTMLImageElement
                  target.src = '/images/placeholder.jpg'
                }}
              />

              {/* Gradient Overlay */}
              <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/20 to-transparent" />

              {/* Navigation Arrows */}
              <button
                onClick={handlePrevImage}
                className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-full bg-black/30 hover:bg-black/50 transition-colors flex items-center justify-center text-white"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <button
                onClick={handleNextImage}
                className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-full bg-black/30 hover:bg-black/50 transition-colors flex items-center justify-center text-white"
              >
                <ChevronRight className="w-6 h-6" />
              </button>

              {/* Page Indicator */}
              <div className="absolute bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 px-3 sm:px-5 py-2 sm:py-3 bg-black/30 rounded-full text-white text-sm sm:text-base">
                {currentImageIndex + 1} / {images.length}
              </div>
            </div>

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
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-xl sm:text-2xl lg:text-[28px] font-normal text-neutral-800 mb-2">
                  {media.name}
                </h1>
                <p className="text-base sm:text-lg text-neutral-800">
                  {media.location.address}
                </p>
              </div>
            </div>

            {/* Description */}
            <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed mb-4">
              {media.description || '테헤란로와 영동대로가 교차하는 삼성역 사거리에 위치, 하루 약 100만 명의 유동인구가 오가는 독보적인 입지를 자랑합니다. 강남 비즈니스 중심지에서 최고의 광고 효과를 경험하세요.'}
            </p>

            {/* Detail Info Link */}
            <button
              onClick={() => setShowDetailModal(true)}
              className="text-xs sm:text-sm text-neutral-800 underline mb-6 hover:text-gray-700 transition-colors"
            >
              광고 상세 정보
            </button>

            {/* Action Buttons below Detail Info */}
            <div className="flex gap-2 mb-8">
              <button
                onClick={() => toggleBookmark(media)}
                className="w-10 h-10 rounded-full border border-neutral-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
              >
                <Bookmark
                  className={`w-5 h-5 ${
                    isBookmarked(media.id) ? 'fill-brand-primary text-brand-primary' : 'text-gray-600'
                  }`}
                />
              </button>
              <button
                onClick={handleShare}
                className="w-10 h-10 rounded-full border border-neutral-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
              >
                <Share2 className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            {/* Delivery Options or Media Selection for Subway */}
            <div className="mb-8 sm:mb-10 border-t-1 pt-7 border-neutral-200">
              <h3 className="text-sm sm:text-base text-neutral-800 mb-3 sm:mb-4">
                {isSubway ? '매체 선택 (다중 선택 가능)' : '송출 방식'}
              </h3>
              <div className="space-y-3">
                {isSubway ? (
                  // 지하철 다중 선택
                  subwayOptions.map((option: SubwayMediaOption) => {
                    const isSelected = selectedSubwayOptions.some(o => o.id === option.id)
                    return (
                      <button
                        key={option.id}
                        onClick={() => toggleSubwayOption(option)}
                        className={`w-full min-h-[56px] h-auto rounded-full px-6 py-3 transition-all ${
                          isSelected
                            ? 'bg-white border border-neutral-800'
                            : 'bg-white border border-neutral-200 hover:bg-neutral-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className="text-xs sm:text-sm text-neutral-800 text-left flex-1">
                            {option.name} - {option.location}
                          </span>
                          <span className="text-xs sm:text-sm text-neutral-800 text-right whitespace-nowrap flex-shrink-0">
                            {formatPrice(option.price)}원/{option.priceUnit === 'month' ? '월' : option.priceUnit === 'week' ? '주' : '일'}
                          </span>
                        </div>
                      </button>
                    )
                  })
                ) : (
                  // 기존 단일 선택 (다른 매체)
                  deliveryOptions.map((option: DeliveryOption) => (
                    <button
                      key={option.id}
                      onClick={() => setSelectedOption(option)}
                      className={`w-full min-h-[56px] h-auto rounded-full px-6 py-3 transition-all ${
                        selectedOption.id === option.id
                          ? 'bg-white border border-neutral-800'
                          : 'bg-white border border-neutral-200 hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="text-xs sm:text-sm text-neutral-800 text-left flex-1">
                          {option.name} ({option.description})
                        </span>
                        <span className="text-xs sm:text-sm text-neutral-800 text-right whitespace-nowrap flex-shrink-0">
                          {formatPrice(option.price)}원/{option.priceUnit === 'month' ? '월' : option.priceUnit === 'week' ? '주' : '일'}
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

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

      {/* Floating CTA - Mobile Bottom Bar */}
      <div className="fixed bottom-0 sm:bottom-6 md:bottom-10 lg:bottom-16 xl:bottom-20 right-0 sm:right-6 md:right-10 lg:right-16 xl:right-20 z-101 left-0 sm:left-auto">
        <div
          className="bg-white rounded-none sm:rounded-full px-3 sm:px-4 lg:px-5 pr-2 py-2 flex flex-col sm:flex-row items-center justify-between min-w-[280px] sm:min-w-[320px] md:min-w-[380px] lg:min-w-[440px] w-full sm:w-auto h-auto sm:h-14 md:h-16"
          style={{
            boxShadow: '0px 0px 1px 0px rgba(0,0,0,0.02), 0px 6px 8px 0px rgba(0,0,0,0.1), 0px 16px 56px 0px rgba(0,0,0,0.2)',
          }}
        >
          <div className="flex flex-col h-10 sm:h-11 md:h-12 justify-center mb-1.5 sm:mb-0">
            <div className="text-sm sm:text-base md:text-lg font-semibold text-neutral-700 leading-tight tracking-tight sm:tracking-[-0.3px] md:tracking-[-0.45px]">
              {formatPrice(totalPrice)}원
            </div>
            <div className="text-[10px] sm:text-[11px] md:text-xs font-light text-neutral-500 leading-tight tracking-[-0.2px] sm:tracking-[-0.3px]">
              부가세 별도
            </div>
          </div>

          <button
            onClick={handleAddToCampaign}
            className="px-3 sm:px-4 py-1.5 sm:py-2 md:py-2.5 lg:py-3 h-8 sm:h-10 md:h-11 lg:h-12 rounded-full font-semibold text-xs sm:text-sm md:text-[15px] lg:text-base tracking-tight sm:tracking-[-0.2px] md:tracking-[-0.3px] lg:tracking-[-0.4px] leading-snug w-full sm:w-[180px] md:w-[200px] lg:w-[212px] bg-brand-primary text-white hover:bg-brand-primary-light transition-colors"
          >
            캠페인 추가
          </button>
        </div>
      </div>

      {/* Detail Modal */}
      {showDetailModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl sm:rounded-[24px] w-full max-w-[760px] max-h-[80vh] overflow-hidden">
            <div className="h-16 bg-white flex items-center justify-center relative border-b border-gray-200">
              <h2 className="text-xl text-neutral-800">광고 상세 정보</h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="absolute right-6 top-5"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-4 sm:p-6 lg:p-8 overflow-y-auto max-h-[calc(80vh-64px)]">
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-neutral-700 mb-3">매체 사양</h3>
                  <p className="text-sm text-neutral-500 leading-relaxed">
                    화면 크기: 100m² (가로 20m × 세로 5m)<br />
                    해상도: 4K UHD (3840 × 2160)<br />
                    위치: 삼성역 2번 출구 정면<br />
                    가시거리: 500m
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-neutral-700 mb-3">운영 정보</h3>
                  <p className="text-sm text-neutral-500 leading-relaxed">
                    운영 시간: 06:00 - 24:00 (18시간)<br />
                    송출 횟수: 시간당 4-6회<br />
                    일일 노출: 약 72-108회<br />
                    유지보수: 매월 첫째 주 월요일
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-neutral-700 mb-3">가격 정책</h3>
                  <p className="text-sm text-neutral-500 leading-relaxed">
                    기본 요금: 월 1억 8천만원 (30초 기준)<br />
                    장기 계약 할인: 6개월 이상 10%, 12개월 이상 15%<br />
                    성수기 할증: 12월 20%, 7-8월 10%<br />
                    취소 수수료: 계약금의 30%
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-neutral-700 mb-3">기술 사양</h3>
                  <p className="text-sm text-neutral-500 leading-relaxed">
                    파일 포맷: MP4, AVI, MOV<br />
                    최대 파일 크기: 2GB<br />
                    권장 비트레이트: 40Mbps<br />
                    오디오: 지원 안 함
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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
          optionIds: isSubway ? selectedSubwayOptions.map(o => o.id) : [selectedOption.id],
          options: isSubway ? selectedSubwayOptions : [selectedOption],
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