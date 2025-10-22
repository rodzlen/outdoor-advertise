'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { ChevronLeft, Search, Bookmark, X, Map } from 'lucide-react'
import { LocationFilter } from '@/components/LocationFilter'
import type { MediaCategory, Location, Media } from '@/types/entities'
import { MediaListMap } from './_source/components/MediaListMap'
import { MediaCard } from '@/components/MediaCard'
import { useBookmarks } from '@/hooks/use-bookmarks'
import { useAuth } from '@/hooks/use-auth'
import { useAuthModal } from '@/components/ui/modal-v2/hooks/use-auth-modal'
import { useV1MediasBillboardListQuery } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'

interface MediaListClientProps {
  searchParams: {
    type?: MediaCategory
    page?: string
    city?: string
    district?: string
    dong?: string
    q?: string
  }
  locations: Location[]
}

export default function MediaListClient({
  searchParams,
  locations,
}: MediaListClientProps) {
  const router = useRouter()
  const { toggleBookmark } = useBookmarks()
  const { isAuthenticated } = useAuth()
  const { openLoginModal } = useAuthModal()
  
  // URL 파라미터 파싱
  const mediaType = searchParams.type || 'billboard'
  const currentPage = Number(searchParams.page || '1')
  const selectedCity = searchParams.city
  const selectedDistrict = searchParams.district
  const selectedDong = searchParams.dong
  const searchQuery = searchParams.q || ''
  
  const [currentDistricts, setCurrentDistricts] = useState<Location[]>([])
  const [currentDongs, setCurrentDongs] = useState<Location[]>([])
  const [searchInput, setSearchInput] = useState(searchQuery)
  
  // 🚀 React Query로 데이터 가져오기 (서버에서 prefetch된 데이터 사용)
  const { 
    data: response, 
    isLoading, 
    error, 
    refetch 
  } = useV1MediasBillboardListQuery({
    variables: {
      query: { page: currentPage }
    }
  })

  const getMediaTitle = () => {
    switch(mediaType) {
      case 'billboard': return '전광판'
      case 'subway': return '지하철'
      case 'busStop': return '버스 정류장'
      case 'apartment': return '아파트 엘리베이터'
      default: return '전광판' // 기본값을 전광판으로 설정
    }
  }

  const mediaCategories = [
    { key: 'billboard', label: '전광판 광고' },
    { key: 'subway', label: '지하철 광고' },
    { key: 'busStop', label: '버스정류장 광고' },
    { key: 'apartment', label: '아파트 엘리베이터 광고' }
  ]

  const [showMap, setShowMap] = useState(false)


  // 🔄 데이터 변환
  const billboardData = response?.results || []
  
  // 이미지 URL 추출 함수
  const extractImageUrl = (imageString: string | null): string | undefined => {
    if (!imageString) return undefined
    const urlMatch = imageString.match(/https?:\/\/[^\s)]+/)
    return urlMatch ? urlMatch[0] : undefined
  }

  // API 응답을 UI 형식으로 변환
  const transformedData = billboardData.map((item) => ({
    id: String(item.media_id),
    name: item.name,
    category: 'billboard' as const,
    imageUrl: extractImageUrl(item.image),
    price: item.min_price,
    priceUnit: item.period_type === '월' ? 'month' as const : 'week' as const,
    availability: 'available' as const,
    location: {
      address: `${item.location.city || ''} ${item.location.district || ''} ${item.location.town || ''}`.trim(),
      city: item.location.city || undefined,
      district: item.location.district || undefined,
      dong: item.location.town || undefined,
      lat: 0,
      lng: 0,
    },
    specifications: {},
    exposureInfo: `최소 ${item.period_value}${item.period_type}`,
    isBookmarked: item.is_bookmarked,
  }))

  // 미디어 데이터를 MediaListMap 형식으로 변환
  const mediaListData = transformedData.map(media => ({
    media_id: Number(media.id),
    name: media.name,
    latitude: media.location.lat,
    longitude: media.location.lng,
    media_types: [{ name: media.category }],
    daily_impressions: media.exposureInfo ? parseInt(media.exposureInfo.match(/\d+/)?.[0] || '0') * 100 : undefined,
    price: media.price,
    images: media.imageUrl ? [{ image_url: media.imageUrl }] : []
  }))

  const handleMediaSelect = (mediaId: number) => {
    window.open(`/media-detail/${mediaId}`, '_blank')
  }

  const handleSearch = () => {
    const params = new URLSearchParams()
    params.set('type', mediaType)
    if (selectedCity) params.set('city', selectedCity)
    if (selectedDistrict) params.set('district', selectedDistrict)
    if (selectedDong) params.set('dong', selectedDong)
    if (searchInput.trim()) {
      params.set('q', searchInput.trim())
    }
    router.push(`/media-list?${params.toString()}`)
  }

  // 시/도 선택 시 구/군 목록 업데이트
  useEffect(() => {
    if (selectedCity) {
      const districts = locations.filter(
        loc => loc.type === 'district' && loc.parentId === selectedCity
      )
      setCurrentDistricts(districts)
    } else {
      setCurrentDistricts([])
      setCurrentDongs([])
    }
  }, [selectedCity, locations])

  // 구/군 선택 시 동 목록 업데이트
  useEffect(() => {
    if (selectedDistrict) {
      const dongs = locations.filter(
        loc => loc.type === 'dong' && loc.parentId === selectedDistrict
      )
      setCurrentDongs(dongs)
    } else {
      setCurrentDongs([])
    }
  }, [selectedDistrict, locations])

  const handleLocationChange = (type: 'all' | 'city' | 'district' | 'dong', locationId: string | null) => {
    const params = new URLSearchParams()
    params.set('type', mediaType)

    if (type === 'all') {
      // 대한민국 전 지역 선택 - 모든 필터 초기화
      router.push(`/media-list?${params.toString()}`)
    } else if (type === 'city') {
      if (locationId) {
        params.set('city', locationId)
      }
      router.push(`/media-list?${params.toString()}`)
    } else if (type === 'district') {
      if (selectedCity) params.set('city', selectedCity)
      if (locationId) {
        params.set('district', locationId)
      }
      router.push(`/media-list?${params.toString()}`)
    } else if (type === 'dong') {
      if (selectedCity) params.set('city', selectedCity)
      if (selectedDistrict) params.set('district', selectedDistrict)
      if (locationId) {
        params.set('dong', locationId)
      }
      router.push(`/media-list?${params.toString()}`)
    }
  }

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams()
    params.set('type', mediaType)
    if (selectedCity) params.set('city', selectedCity)
    if (selectedDistrict) params.set('district', selectedDistrict)
    if (selectedDong) params.set('dong', selectedDong)
    if (searchQuery) params.set('q', searchQuery)
    params.set('page', page.toString())
    router.push(`/media-list?${params.toString()}`)
  }

  // 🔄 로딩 상태 렌더링
  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <div className="container mx-auto py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded mb-4"></div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-64 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 🔄 에러 상태 렌더링
  if (error) {
    return (
      <div className="min-h-screen bg-white">
        <div className="container mx-auto py-8">
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            <p className="font-medium">데이터를 불러오는 중 오류가 발생했습니다</p>
            <p className="text-sm mt-1">{error.message}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">

      {/* Header */}
      <header className="bg-white pt-5">
        {/* Category Tabs */}
        <div className="container mx-auto max-w-full">
          <div className="flex items-center gap-4 overflow-x-auto scrollbar-hide">
            {mediaCategories.map((category) => (
              <button
                key={category.key}
                onClick={() => router.push(`/media-list?type=${category.key}`)}
                className={`py-3 px-1 border-b-2 cursor-pointer whitespace-nowrap transition-all ${
                  mediaType === category.key
                    ? 'border-gray-900 font-semibold text-gray-900'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                {category.label}
              </button>
            ))}
          </div>
        </div>

        {/* 구분선 - 화면 전체 너비 (layout의 padding 무시) */}
        <div className="-mx-5 sm:-mx-20 border-b border-gray-200"></div>

        {/* Filter Bar */}
        <div className="container mx-auto max-w-full">
          <div className="flex items-center justify-between gap-4 py-4">
              {/* Location Filters - 3개의 독립적인 드롭다운 */}
              <div className="flex items-center gap-3">
                {/* 첫 번째 드롭다운: 대한민국 전 지역 또는 시/도 선택 */}
                <LocationFilter
                  locations={[
                    { id: 'all', name: '대한민국 전 지역', type: 'country' as const, displayOrder: 0 },
                    ...locations.filter(loc => loc.type === 'city')
                  ]}
                  selectedLocation={selectedCity || 'all'}
                  onChange={(id) => {
                    if (id === 'all') {
                      handleLocationChange('all', null)
                    } else {
                      handleLocationChange('city', id)
                    }
                  }}
                  placeholder="대한민국 전 지역"
                />

                {/* 두 번째 드롭다운: 구/군 선택 - 시/도 선택 시에만 표시 */}
                {selectedCity && (
                  <LocationFilter
                    locations={currentDistricts}
                    selectedLocation={selectedDistrict}
                    onChange={(id) => handleLocationChange('district', id)}
                    placeholder="구/군 선택"
                  />
                )}

                {/* 세 번째 드롭다운: 동 선택 - 구/군 선택 시에만 표시 */}
                {selectedDistrict && (
                  <LocationFilter
                    locations={currentDongs}
                    selectedLocation={selectedDong}
                    onChange={(id) => handleLocationChange('dong', id)}
                    placeholder="동 선택"
                  />
                )}
              </div>

              {/* Search Bar */}
              <div className="hidden lg:flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-full min-w-[360px]">
                <Search className="w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleSearch()
                    }
                  }}
                  placeholder={`${getMediaTitle()} 광고 검색`}
                  className="flex-1 outline-none text-gray-700 placeholder-gray-400"
                />
            </div>
          </div>
        </div>

        {/* 구분선 - 화면 전체 너비 (layout의 padding 무시) */}
        <div className="-mx-5 sm:-mx-20 border-b border-gray-200"></div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto py-8 max-w-full">
        {/* Page Title */}
        {!showMap && (
          <div className="mb-6">
            <h2 className="text-2xl lg:text-3xl font-bold text-gray-900">{getMediaTitle()} 광고</h2>
            <p className="mt-2 text-sm text-gray-600">총 {response?.count || 0}개의 매체</p>
          </div>
        )}

        {/* Map and Media Grid Container */}
        <div className={`${showMap ? 'h-[calc(100vh-200px)]' : ''}`}>
          {/* Map Section - Show when expanded */}
          {showMap && (
            <div className="h-full w-full rounded-[24px] overflow-hidden relative">
              <MediaListMap
                media={mediaListData}
                onMediaSelect={handleMediaSelect}
                className="h-full"
              />

              {/* Close Button - Positioned over the map */}
              <button
                onClick={() => setShowMap(false)}
                className="absolute top-4 right-4 z-50 w-10 h-10 bg-white rounded-[100px] shadow-[0px_0px_4px_0px_rgba(0,0,0,0.25)] flex items-center justify-center hover:bg-gray-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* Media Grid - Show when not expanded */}
          {!showMap && (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6 mb-20">
              {transformedData.map((item) => (
                <MediaCard
                  key={item.id}
                  variant="media-list"
                  media={{
                    id: String(item.id),
                    name: item.name,
                    imageUrl: item.imageUrl || '/api/placeholder/400/300',
                    price: item.price,
                    priceUnit: item.priceUnit,
                    location: item.location,
                  }}
                  showQuantity={false}
                  showActions={false}
                  onClick={() => window.open(`/media-detail/${item.id}`, '_blank')}
                  onImageClick={() => window.open(`/media-detail/${item.id}`, '_blank')}
                  overlay={(
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        if (!isAuthenticated) {
                          openLoginModal()
                          return
                        }
                        toggleBookmark(item)
                      }}
                      className="absolute top-4 right-4 p-2 bg-white rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-110 z-10"
                      title={item.isBookmarked ? '관심 해제' : '관심 등록'}
                    >
                      <Bookmark
                        className={`w-5 h-5 transition-colors ${
                          item.isBookmarked
                            ? 'fill-[#6040B0] text-brand-primary'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      />
                    </button>
                  )}
                />
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {!showMap && response && Math.ceil((response.count || 0) / 20) >= 1 && (
          <div className="flex items-center justify-center gap-2 pb-20">
            <button
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50 cursor-pointer"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-5 h-5 text-gray-400" />
            </button>

            {/* Page Numbers */}
            {Array.from({ length: Math.min(5, Math.ceil((response.count || 0) / 20)) }, (_, i) => {
              const totalPages = Math.ceil((response.count || 0) / 20)
              let pageNum
              if (totalPages <= 5) {
                pageNum = i + 1
              } else if (currentPage <= 3) {
                pageNum = i + 1
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i
              } else {
                pageNum = currentPage - 2 + i
              }

              return (
                <button
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                    currentPage === pageNum
                      ? 'bg-gray-900 text-white'
                      : 'hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  {pageNum}
                </button>
              )
            })}

            {response && currentPage < Math.ceil((response.count || 0) / 20) - 2 && Math.ceil((response.count || 0) / 20) > 5 && (
              <>
                <span className="px-2 text-gray-700">...</span>
                <button
                  onClick={() => handlePageChange(Math.ceil((response.count || 0) / 20))}
                  className="w-8 h-8 rounded-lg hover:bg-gray-100 text-gray-700 text-sm font-medium transition-colors"
                >
                  {Math.ceil((response.count || 0) / 20)}
                </button>
              </>
            )}

            <button
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50 cursor-pointer"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={response && currentPage === Math.ceil((response.count || 0) / 20)}
            >
              <ChevronLeft className="w-5 h-5 text-gray-900 rotate-180" />
            </button>
          </div>
        )}
      </main>

      {/* Floating Map Button - Hide when map is expanded */}
      {!showMap && (
        <button
          className="fixed bottom-8 right-1/3 transform -translate-x-1/2 z-40 flex items-center gap-2 px-6 py-3 bg-white rounded-full shadow-[0px_0px_1px_0px_rgba(0,0,0,0.02),0px_6px_8px_0px_rgba(0,0,0,0.1),0px_16px_56px_0px_rgba(0,0,0,0.2)] border border-gray-900 hover:shadow-xl transition-shadow"
          onClick={() => setShowMap(true)}
        >
          <Map className="w-5 h-5" />
          <span className="font-semibold">지도</span>
        </button>
      )}
    </div>
  )
}
