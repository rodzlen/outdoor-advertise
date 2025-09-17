'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, Bookmark, Share2, Plus, Minus, Maximize2, X } from 'lucide-react'
import type { Media, Location } from '@/lib/server/mockDb'
import { useBookmarks } from '@/hooks/use-bookmarks'
import { NaverMap, type MapMarker } from '@/components/naver-map'
import { ModalVariants } from '@/components/ui/modal/modal-variants'

interface MediaDetailClientProps {
  media: Media & {
    images?: string[]
    deliveryOptions?: DeliveryOption[]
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

// Mock delivery options - 실제로는 API에서 받아옴
const mockDeliveryOptions: DeliveryOption[] = [
  { id: '1', name: '30초', description: '1일 70회', price: 180000000, priceUnit: 'month' },
  { id: '2', name: '20초', description: '1일 100회', price: 150000000, priceUnit: 'month' },
  { id: '3', name: '15초', description: '1일 130회', price: 120000000, priceUnit: 'month' },
]

// Mock images - 실제로는 media.images에서 받아옴
const mockImages = [
  '/api/placeholder/1200/700',
  '/api/placeholder/1200/700',
  '/api/placeholder/1200/700',
  '/api/placeholder/1200/700',
  '/api/placeholder/1200/700',
]

export default function MediaDetailClient({ media, locations }: MediaDetailClientProps) {
  const router = useRouter()
  const { isBookmarked, toggleBookmark } = useBookmarks()

  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState(mockDeliveryOptions[0])
  const [duration, setDuration] = useState(1)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)

  const images = media.images || mockImages
  const deliveryOptions = media.deliveryOptions || mockDeliveryOptions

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

  const totalPrice = selectedOption.price * duration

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
    // 캠페인 추가 로직
    console.log('Adding to campaign:', {
      mediaId: media.id,
      optionId: selectedOption.id,
      duration,
      totalPrice
    })
    // 성공 토스트 표시
    // 캠페인 페이지로 이동
  }

  // 지도용 마커 데이터
  const mapMarker: MapMarker = {
    id: media.id,
    lat: media.location.lat,
    lng: media.location.lng,
    title: media.name,
    exposureInfo: media.exposureInfo || '20초 (1일 100회)',
    price: `${formatPrice(media.price)}원/${media.priceUnit === 'month' ? '월' : media.priceUnit === 'week' ? '주' : '일'}`,
    imageUrl: media.imageUrl,
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Main Content */}
      <main className="container mx-auto py-8">
        <div className="flex gap-[68px]">
          {/* Left Column - Image Gallery */}
          <div className="w-[1017px]">
            <div className="relative h-[700px] rounded-[24px] overflow-hidden bg-gray-100">
              <Image
                src={images[currentImageIndex]}
                alt={`${media.name} - Image ${currentImageIndex + 1}`}
                fill
                className="object-cover"
                priority
              />

              {/* Gradient Overlay */}
              <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/20 to-transparent" />

              {/* Navigation Arrows */}
              <button
                onClick={handlePrevImage}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-black/30 hover:bg-black/50 transition-colors flex items-center justify-center text-white"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <button
                onClick={handleNextImage}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-black/30 hover:bg-black/50 transition-colors flex items-center justify-center text-white"
              >
                <ChevronRight className="w-6 h-6" />
              </button>

              {/* Page Indicator */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-5 py-3 bg-black/30 rounded-[100px] text-white text-base">
                {currentImageIndex + 1} / {images.length}
              </div>
            </div>
          </div>

          {/* Right Column - Media Info */}
          <div className="flex-1 max-w-[406px]">
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-[28px] font-normal text-[#111111] mb-2">
                  {media.name}
                </h1>
                <p className="text-lg text-[#111111]">
                  {media.location.address}
                </p>
              </div>
            </div>

            {/* Description */}
            <p className="text-sm text-[#767676] leading-relaxed mb-4">
              {media.description || '테헤란로와 영동대로가 교차하는 삼성역 사거리에 위치, 하루 약 100만 명의 유동인구가 오가는 독보적인 입지를 자랑합니다. 강남 비즈니스 중심지에서 최고의 광고 효과를 경험하세요.'}
            </p>

            {/* Detail Info Link */}
            <button
              onClick={() => setShowDetailModal(true)}
              className="text-sm text-[#111111] underline mb-2 hover:text-gray-700 transition-colors"
            >
              광고 상세 정보
            </button>

            {/* Action Buttons below Detail Info */}
            <div className="flex gap-2 mb-8">
              <button
                onClick={() => toggleBookmark(media)}
                className="w-10 h-10 rounded-full border border-[#E5E5EC] flex items-center justify-center hover:bg-gray-50 transition-colors"
              >
                <Bookmark
                  className={`w-5 h-5 ${
                    isBookmarked(media.id) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-600'
                  }`}
                />
              </button>
              <button
                onClick={handleShare}
                className="w-10 h-10 rounded-full border border-[#E5E5EC] flex items-center justify-center hover:bg-gray-50 transition-colors"
              >
                <Share2 className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            {/* Delivery Options */}
            <div className="mb-8">
              <h3 className="text-base text-[#111111] mb-4">송출 방식</h3>
              <div className="space-y-3">
                {deliveryOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setSelectedOption(option)}
                    className={`w-full h-14 rounded-[100px] px-6 flex items-center justify-between transition-all ${
                      selectedOption.id === option.id
                        ? 'bg-white border border-[#111111]'
                        : 'bg-white border border-[#E5E5EC] hover:bg-[#F7F7FB]'
                    }`}
                  >
                    <span className="text-sm text-[#111111]">
                      {option.name} ({option.description})
                    </span>
                    <span className="text-sm text-[#111111]">
                      {formatPrice(option.price)}원/{option.priceUnit === 'month' ? '월' : option.priceUnit === 'week' ? '주' : '일'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Duration Selection */}
            <div className="mb-8">
              <h3 className="text-base text-[#111111] mb-4">기간</h3>
              <div className="flex items-center gap-4">
                <button
                  onClick={handleDecreaseDuration}
                  disabled={duration <= 1}
                  className="w-10 h-10 rounded-full border border-[#E5E5EC] flex items-center justify-center hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-sm text-[#191919]">{duration}개월</span>
                <button
                  onClick={handleIncreaseDuration}
                  disabled={duration >= 12}
                  className="w-10 h-10 rounded-full border border-[#E5E5EC] flex items-center justify-center hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Map Section */}
        <div className="mt-16">
          <div className="w-[1016px] h-[480px] rounded-[24px] overflow-hidden relative">
            <NaverMap
              width="100%"
              height="100%"
              center={{ lat: media.location.lat, lng: media.location.lng }}
              zoom={15}
              markers={[mapMarker]}
              className="rounded-[24px]"
            />

            {/* Map Controls */}
            <div className="absolute top-4 right-4 flex flex-col gap-2">
              <button className="w-10 h-10 bg-white rounded-full shadow-md flex items-center justify-center hover:bg-gray-50">
                <Maximize2 className="w-5 h-5" />
              </button>
              <div className="flex flex-col bg-white rounded-full shadow-md overflow-hidden">
                <button className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 border-b border-[#E5E5EC]">
                  <Plus className="w-5 h-5" />
                </button>
                <button className="w-10 h-10 flex items-center justify-center hover:bg-gray-50">
                  <Minus className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Floating CTA */}
      <div className="fixed bottom-20 right-[calc(8.333%+54px)] bg-white rounded-[100px] shadow-[0px_0px_1px_rgba(0,0,0,0.02),0px_6px_8px_rgba(0,0,0,0.1),0px_16px_56px_rgba(0,0,0,0.2)] px-6 py-2 flex items-center gap-6">
        <div>
          <p className="text-lg font-semibold text-[#222222]">
            {formatPrice(totalPrice)}원
          </p>
          <p className="text-xs font-light text-[#767676]">부가세 별도</p>
        </div>
        <button
          onClick={handleAddToCampaign}
          className="px-12 py-3 bg-[#6040B0] text-white text-base font-semibold rounded-[100px] hover:bg-[#5030A0] transition-colors"
        >
          캠페인 추가
        </button>
      </div>

      {/* Detail Modal */}
      {showDetailModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center">
          <div className="bg-white rounded-[24px] w-[760px] max-h-[80vh] overflow-hidden">
            <div className="h-16 bg-white flex items-center justify-center relative border-b border-gray-200">
              <h2 className="text-xl text-[#111111]">광고 상세 정보</h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="absolute right-6 top-5"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-8 overflow-y-auto max-h-[calc(80vh-64px)]">
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-[#222222] mb-3">매체 사양</h3>
                  <p className="text-sm text-[#767676] leading-relaxed">
                    화면 크기: 100m² (가로 20m × 세로 5m)<br />
                    해상도: 4K UHD (3840 × 2160)<br />
                    위치: 삼성역 2번 출구 정면<br />
                    가시거리: 500m
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#222222] mb-3">운영 정보</h3>
                  <p className="text-sm text-[#767676] leading-relaxed">
                    운영 시간: 06:00 - 24:00 (18시간)<br />
                    송출 횟수: 시간당 4-6회<br />
                    일일 노출: 약 72-108회<br />
                    유지보수: 매월 첫째 주 월요일
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#222222] mb-3">가격 정책</h3>
                  <p className="text-sm text-[#767676] leading-relaxed">
                    기본 요금: 월 1억 8천만원 (30초 기준)<br />
                    장기 계약 할인: 6개월 이상 10%, 12개월 이상 15%<br />
                    성수기 할증: 12월 20%, 7-8월 10%<br />
                    취소 수수료: 계약금의 30%
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#222222] mb-3">기술 사양</h3>
                  <p className="text-sm text-[#767676] leading-relaxed">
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

      {/* Share Modal - Using Common Component */}
      <ModalVariants.Share
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
      />
    </div>
  )
}