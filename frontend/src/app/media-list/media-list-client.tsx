'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import Image from 'next/image'
import { ChevronLeft, Search, Bookmark, X } from 'lucide-react'
import { LocationFilter } from '@/components/LocationFilter'
import type { MediaCategory, Location } from '@/lib/server/mockDb'
import type { MediaListResponse } from '@/lib/api/services/mediaService'
import { NaverMap, type MapMarker } from '@/components/naver-map'
import { useBookmarks } from '@/hooks/use-bookmarks'
import { DEFAULT_LOCATIONS } from '@/lib/constants/location'

interface MediaListClientProps {
  initialData: MediaListResponse
  locations: Location[]
  mediaType: MediaCategory
  currentPage: number
  selectedCity?: string
  selectedDistrict?: string
  selectedDong?: string
  searchQuery?: string
}

export default function MediaListClient({
  initialData,
  locations,
  mediaType,
  currentPage,
  selectedCity,
  selectedDistrict,
  selectedDong,
  searchQuery = ''
}: MediaListClientProps) {
  const router = useRouter()
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const [currentDistricts, setCurrentDistricts] = useState<Location[]>([])
  const [currentDongs, setCurrentDongs] = useState<Location[]>([])
  const [isMapExpanded, setIsMapExpanded] = useState(false)
  const [zoomLevel, setZoomLevel] = useState(13)
  const [searchInput, setSearchInput] = useState(searchQuery)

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

  const formatPrice = (price: number) => {
    if (price >= 100000000) {
      return `${Math.floor(price / 100000000)}억`
    } else if (price >= 10000000) {
      const eok = Math.floor(price / 100000000)
      const cheon = Math.floor((price % 100000000) / 10000000)
      return eok > 0 ? `${eok}억 ${cheon}천만` : `${cheon}천만`
    } else if (price >= 1000000) {
      return `${Math.floor(price / 1000000)}백만`
    } else if (price >= 10000) {
      return `${Math.floor(price / 10000)}만`
    }
    return price.toLocaleString()
  }

  // 지도용 마커 데이터 변환
  const mapMarkers: MapMarker[] = initialData.data.map((media) => ({
    id: media.id,
    lat: media.location.lat,
    lng: media.location.lng,
    title: media.name,
    exposureInfo: media.exposureInfo || '20초 (1일 100회)',
    price: `${formatPrice(media.price)}원/${media.priceUnit === 'month' ? '월' : media.priceUnit === 'week' ? '주' : '일'}`,
    imageUrl: media.imageUrl,
  }))

  // 지도 중심점 계산
  const mapCenter = mapMarkers.length > 0
    ? {
        lat: mapMarkers.reduce((sum, m) => sum + m.lat, 0) / mapMarkers.length,
        lng: mapMarkers.reduce((sum, m) => sum + m.lng, 0) / mapMarkers.length,
      }
    : DEFAULT_LOCATIONS.GANGNAM_STATION

  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(prev + 1, 18))
  }

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(prev - 1, 10))
  }

  const handleMapToggle = () => {
    setIsMapExpanded(!isMapExpanded)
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

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        {/* Category Tabs */}
        <div className="border-b border-gray-200">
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
        </div>

        {/* Filter Bar */}
        <div className="border-gray-200">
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
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto py-8 max-w-full">
        {/* Page Title */}
        {!isMapExpanded && (
          <div className="mb-6">
            <h2 className="text-2xl lg:text-3xl font-bold text-gray-900">{getMediaTitle()} 광고</h2>
            <p className="mt-2 text-sm text-gray-600">총 {initialData.total}개의 매체</p>
          </div>
        )}

        {/* Map and Media Grid Container */}
        <div className={`${isMapExpanded ? 'h-[calc(100vh-200px)]' : ''}`}>
          {/* Map Section - Show when expanded */}
          {isMapExpanded && (
            <div className="h-full w-full rounded-[24px] overflow-hidden relative">
              <NaverMap
                width="100%"
                height="100%"
                center={mapCenter}
                zoom={zoomLevel}
                markers={mapMarkers}
                className="rounded-[24px]"
              />

              {/* Map Controls */}
              <div className="absolute top-4 right-4 flex flex-col gap-4">
                {/* Close Button */}
                <button
                  onClick={handleMapToggle}
                  className="w-10 h-10 bg-white rounded-[100px] shadow-[0px_0px_4px_0px_rgba(0,0,0,0.25)] flex items-center justify-center hover:bg-gray-50"
                >
                  <X className="w-5 h-5" />
                </button>

                {/* Zoom Controls */}
                <div className="flex flex-col w-10 bg-white rounded-[100px] shadow-[0px_0px_4px_0px_rgba(0,0,0,0.25)] overflow-hidden">
                  <button
                    onClick={handleZoomIn}
                    className="h-10 flex items-center justify-center hover:bg-gray-50 border-b border-[#E5E5EC]"
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path d="M12 5v14M5 12h14" stroke="#111111" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                  </button>
                  <button
                    onClick={handleZoomOut}
                    className="h-10 flex items-center justify-center hover:bg-gray-50"
                  >
                    <div className="w-[8.889px] h-[1.111px] bg-[#111111] rounded-[500px]" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Media Grid - Show when not expanded */}
          {!isMapExpanded && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 mb-20">
              {initialData.data.map((item) => (
            <div
              key={item.id}
              className={`group relative hover:scale-[1.02] transition-transform duration-200 cursor-pointer ${
                item.id === '70' || item.id === '71' ? 'bg-red-50' : ''
              }`}
              onClick={() => {
                router.push(`/media-detail/${item.id}`)
              }}
            >
              <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100 mb-4 group-hover:shadow-lg transition-shadow">
                <Image
                  src={item.imageUrl || '/api/placeholder/400/300'}
                  alt={item.name}
                  fill
                  className="object-contain w-full h-full"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                  priority={false}
                />

                {/* Bookmark Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleBookmark(item)
                  }}
                  className="absolute top-4 right-4 p-2 bg-white rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-110 z-10"
                >
                  <Bookmark
                    className={`w-5 h-5 transition-colors ${
                      isBookmarked(item.id)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  />
                </button>
              </div>

              <div className="px-2">
                <h3 className="font-semibold text-gray-900 text-sm mb-1 line-clamp-1">
                  {item.name}
                </h3>
                <p className="text-gray-600 text-sm mb-2.5">
                  {item.location.district || item.location.city || item.location.address}
                </p>
                <div className="flex items-center justify-between">
                  <p className="font-bold text-gray-900 text-lg">
                    {formatPrice(item.price)}
                    <span className="font-bold text-lg ml-0.5">
                      {item.priceUnit === 'month' ? '원/월' : item.priceUnit === 'week' ? '원/주' : '원/일'}
                    </span>
                  </p>
                </div>
              </div>
            </div>
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {!isMapExpanded && initialData.totalPages >= 1 && (
          <div className="flex items-center justify-center gap-2 pb-20">
            <button
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50 cursor-pointer"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-5 h-5 text-gray-400" />
            </button>

            {/* Page Numbers */}
            {Array.from({ length: Math.min(5, initialData.totalPages) }, (_, i) => {
              let pageNum
              if (initialData.totalPages <= 5) {
                pageNum = i + 1
              } else if (currentPage <= 3) {
                pageNum = i + 1
              } else if (currentPage >= initialData.totalPages - 2) {
                pageNum = initialData.totalPages - 4 + i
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

            {currentPage < initialData.totalPages - 2 && initialData.totalPages > 5 && (
              <>
                <span className="px-2 text-gray-700">...</span>
                <button
                  onClick={() => handlePageChange(initialData.totalPages)}
                  className="w-8 h-8 rounded-lg hover:bg-gray-100 text-gray-700 text-sm font-medium transition-colors"
                >
                  {initialData.totalPages}
                </button>
              </>
            )}

            <button
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50 cursor-pointer"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === initialData.totalPages}
            >
              <ChevronLeft className="w-5 h-5 text-gray-900 rotate-180" />
            </button>
          </div>
        )}
      </main>

      {/* Floating Map Button - Hide when map is expanded */}
      {/* {!isMapExpanded && (
        <button
          className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-40 flex items-center gap-2 px-6 py-3 bg-white rounded-full shadow-[0px_0px_1px_0px_rgba(0,0,0,0.02),0px_6px_8px_0px_rgba(0,0,0,0.1),0px_16px_56px_0px_rgba(0,0,0,0.2)] border border-gray-900 hover:shadow-xl transition-shadow"
          onClick={handleMapToggle}
        >
          <Map className="w-5 h-5" />
          <span className="font-semibold">지도</span>
        </button>
      )} */}
    </div>
  )
}