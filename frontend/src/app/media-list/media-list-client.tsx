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
import { useMediaList } from '@/hooks/use-media-list'

interface MediaListClientProps {
  searchParams: {
    type?: MediaCategory
    page?: string
    city?: string
    district?: string
    dong?: string
    q?: string
    productType?: 'single' | 'package'
  }
  locations: Location[]
}

export default function MediaListClient({ searchParams, locations }: MediaListClientProps) {
  const router = useRouter()
  const { toggleBookmark } = useBookmarks()
  const { isAuthenticated } = useAuth()
  const { openLoginModal } = useAuthModal()

  // 탭 상태 관리 - 로컬 상태 사용
  const [activeTab, setActiveTab] = useState<MediaCategory>(searchParams.type || 'billboard')
  const [activeProductType, setActiveProductType] = useState<'single' | 'package'>(
    (searchParams.productType || 'single') as 'single' | 'package'
  )
  
  // URL 파라미터 파싱
  const mediaType = activeTab
  const productType = activeProductType
  // 탭이나 상품타입이 변경되면 페이지를 1로 리셋, 같으면 URL의 페이지 사용
  const isTabChanged = mediaType !== (searchParams.type || 'billboard')
  const isProductTypeChanged = productType !== (searchParams.productType || 'single')
  const currentPage = (isTabChanged || isProductTypeChanged) ? 1 : Number(searchParams.page || '1')
  const selectedCity = searchParams.city
  const selectedDistrict = searchParams.district
  const selectedDong = searchParams.dong
  const searchQuery = searchParams.q || ''

  const [currentDistricts, setCurrentDistricts] = useState<Location[]>([])
  const [currentDongs, setCurrentDongs] = useState<Location[]>([])
  const [searchInput, setSearchInput] = useState(searchQuery)

  // 🚀 통합 미디어 훅으로 타입별 데이터 가져오기
  const {
    data: transformedData,
    mapData: mediaListData,
    isLoading,
    error,
    refetch,
    pagination,
  } = useMediaList(mediaType, {
    query: {
      page: currentPage, // URL의 page 파라미터 사용
      // 지역 필터 파라미터 추가 (API는 town으로 받음)
      ...(selectedCity && selectedCity !== 'all' && { city: selectedCity }),
      ...(selectedDistrict && { district: selectedDistrict }),
      ...(selectedDong && { town: selectedDong }), // dong → town으로 매핑
      // 검색어 파라미터 추가
      ...(searchQuery && { name: searchQuery }),
    },
    productType: mediaType === 'busStop' || mediaType === 'apartment' ? productType : undefined, // 버스/엘리베이터 탭일 때만 productType 전달
  })

  const getMediaTitle = () => {
    switch (mediaType) {
      case 'billboard':
        return '전광판'
      case 'busStop':
        return '버스 정류장'
      case 'apartment':
        return '아파트 엘리베이터'
      default:
        return '전광판' // 기본값을 전광판으로 설정
    }
  }

  const mediaCategories = [
    { key: 'billboard', label: '전광판 광고' },
    { key: 'busStop', label: '버스정류장 광고' },
    { key: 'apartment', label: '아파트 엘리베이터 광고' },
  ]

  const [showMap, setShowMap] = useState(false)

  const handleMediaSelect = (mediaId: number) => {
    // 마커 클릭 시에는 아무것도 하지 않음 (정보창만 표시)
    // 정보창 클릭 시에만 새 탭에서 상세 페이지가 열리도록 naver-map.tsx에서 처리됨
    console.log('마커 클릭됨:', mediaId)
  }

  const handleSearch = () => {
    const params = new URLSearchParams()
    params.set('type', mediaType)
    // 버스나 엘리베이터 탭이면 productType 유지
    if (mediaType === 'busStop' || mediaType === 'apartment') {
      params.set('productType', productType)
    }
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
        (loc) => loc.type === 'district' && loc.parentId === selectedCity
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
        (loc) => loc.type === 'dong' && loc.parentId === selectedDistrict
      )
      setCurrentDongs(dongs)
    } else {
      setCurrentDongs([])
    }
  }, [selectedDistrict, locations])

  // 로그인 시 미디어 리스트 refetch (북마크 상태 업데이트)
  useEffect(() => {
    if (isAuthenticated) {
      refetch()
    }
  }, [isAuthenticated, refetch])

  // 패키지 탭으로 전환 시 지도 자동 닫기
  useEffect(() => {
    if (productType === 'package' && showMap) {
      setShowMap(false)
    }
  }, [productType])

  const handleLocationChange = (
    type: 'all' | 'city' | 'district' | 'dong',
    locationId: string | null
  ) => {
    const params = new URLSearchParams()
    params.set('type', mediaType)
    // 버스나 엘리베이터 탭이면 productType 유지
    if (mediaType === 'busStop' || mediaType === 'apartment') {
      params.set('productType', productType)
    }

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
    // 버스나 엘리베이터 탭이면 productType 유지
    if (mediaType === 'busStop' || mediaType === 'apartment') {
      params.set('productType', productType)
    }
    if (selectedCity) params.set('city', selectedCity)
    if (selectedDistrict) params.set('district', selectedDistrict)
    if (selectedDong) params.set('dong', selectedDong)
    if (searchQuery) params.set('q', searchQuery)
    params.set('page', page.toString())
    router.push(`/media-list?${params.toString()}`)
  }

  const handleProductTypeChange = (type: 'single' | 'package') => {
    setActiveProductType(type)
    // URL도 함께 업데이트하되 즉시 네비게이션은 하지 않음
    const params = new URLSearchParams()
    params.set('type', mediaType)
    params.set('productType', type)
    if (selectedCity) params.set('city', selectedCity)
    if (selectedDistrict) params.set('district', selectedDistrict)
    if (selectedDong) params.set('dong', selectedDong)
    if (searchQuery) params.set('q', searchQuery)
    params.set('page', '1')
    window.history.replaceState(null, '', `/media-list?${params.toString()}`)
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white pt-5">
        {/* Category Tabs */}
        <div className="container mx-auto max-w-full">
          <div className="scrollbar-hide flex items-center gap-4 overflow-x-auto">
            {mediaCategories.map((category) => (
              <button
                key={category.key}
                onClick={() => {
                  setActiveTab(category.key as MediaCategory)
                  // 탭 변경 시 항상 단일상품으로 초기화
                  setActiveProductType('single')
                  // URL도 함께 업데이트하되 즉시 네비게이션은 하지 않음
                  const params = new URLSearchParams()
                  params.set('type', category.key)
                  // 탭 변경시 페이지는 1로 리셋
                  params.set('page', '1')
                  window.history.replaceState(null, '', `/media-list?${params.toString()}`)
                }}
                className={`cursor-pointer border-b-2 px-1 py-3 whitespace-nowrap transition-all ${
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
        <div className="-mx-5 border-b border-gray-200 sm:-mx-20"></div>

        {/* Filter Bar */}
        <div className="container mx-auto max-w-full">
          <div className="flex items-center justify-between gap-4 py-4">
            {/* Location Filters - 3개의 독립적인 드롭다운 */}
            <div className="flex items-center gap-3">
              {/* 첫 번째 드롭다운: 대한민국 전 지역 또는 시/도 선택 */}
              <LocationFilter
                locations={[
                  {
                    id: 'all',
                    name: '대한민국 전 지역',
                    type: 'country' as const,
                    displayOrder: 0,
                  },
                  ...locations.filter((loc) => loc.type === 'city'),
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

              {/* 버스/엘리베이터 탭일 때만 보이는 단일/패키지 필터 */}
              {(mediaType === 'busStop' || mediaType === 'apartment') && (
                <div className="ml-4 flex items-center gap-2">
                  <button
                    onClick={() => handleProductTypeChange('single')}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
                      productType === 'single'
                        ? 'bg-gray-900 text-white'
                        : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    단일 상품
                  </button>
                  <button
                    onClick={() => handleProductTypeChange('package')}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
                      productType === 'package'
                        ? 'bg-gray-900 text-white'
                        : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    패키지 상품
                  </button>
                </div>
              )}
            </div>

            {/* Search Bar */}
            <div className="hidden min-w-[360px] items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2 lg:flex">
              <Search className="h-5 w-5 text-gray-400" />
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
                className="flex-1 text-gray-700 placeholder-gray-400 outline-none"
              />
            </div>
          </div>
        </div>

        {/* 구분선 - 화면 전체 너비 (layout의 padding 무시) */}
        <div className="-mx-5 border-b border-gray-200 sm:-mx-20"></div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto max-w-full py-8">
        {/* 🔄 로딩 상태일 때 콘텐츠 영역만 스켈레톤 */}
        {isLoading ? (
          <>
            {/* Page Title Skeleton */}
            <div className="mb-6 animate-pulse">
              <div className="h-8 w-40 rounded bg-gray-200 mb-2"></div>
              <div className="h-4 w-24 rounded bg-gray-200"></div>
            </div>

            {/* Media Grid Skeleton */}
            <div className="mb-20 grid grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 animate-pulse">
              {[...Array(10)].map((_, i) => (
                <div key={`skeleton-${mediaType}-${i}`} className="space-y-3">
                  {/* 이미지 영역 */}
                  <div className="aspect-square w-full rounded-2xl bg-gray-200"></div>
                  {/* 텍스트 영역 */}
                  <div className="space-y-2 px-1">
                    <div className="h-4 w-3/4 rounded bg-gray-200"></div>
                    <div className="h-3 w-1/2 rounded bg-gray-200"></div>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : error ? (
          // 🔄 에러 상태
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">
            <p className="font-medium">데이터를 불러오는 중 오류가 발생했습니다</p>
            <p className="mt-1 text-sm">{error.message}</p>
          </div>
        ) : (
          <>
            {/* Page Title */}
            {!showMap && (
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 lg:text-3xl">{getMediaTitle()} 광고</h2>
                <p className="mt-2 text-sm text-gray-600">총 {pagination.totalCount || 0}개의 매체</p>
              </div>
            )}

            {/* Map and Media Grid Container */}
            <div className={`${showMap ? 'h-[calc(100vh-200px)]' : ''}`}>
              {/* Map Section - Show when expanded */}
              {showMap && (
                <div className="relative h-full w-full overflow-hidden rounded-[24px]">
                  <MediaListMap
                    media={mediaListData}
                    onMediaSelect={handleMediaSelect}
                    className="h-full"
                  />

                  {/* Close Button - Positioned over the map */}
                  <button
                    onClick={() => setShowMap(false)}
                    className="absolute top-4 right-4 z-50 flex h-10 w-10 items-center justify-center rounded-[100px] bg-white shadow-[0px_0px_4px_0px_rgba(0,0,0,0.25)] hover:bg-gray-50"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              )}

              {/* Media Grid - Show when not expanded */}
              {!showMap && (
                <div className="mb-20 grid grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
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
                      onClick={() => {
                        const params = new URLSearchParams()
                        params.set('type', mediaType)
                        if (mediaType === 'busStop' || mediaType === 'apartment') {
                          params.set('productType', productType)
                        }
                        window.open(`/media-detail/${item.id}?${params.toString()}`, '_blank')
                      }}
                      onImageClick={() => {
                        const params = new URLSearchParams()
                        params.set('type', mediaType)
                        if (mediaType === 'busStop' || mediaType === 'apartment') {
                          params.set('productType', productType)
                        }
                        window.open(`/media-detail/${item.id}?${params.toString()}`, '_blank')
                      }}
                      overlay={
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            if (!isAuthenticated) {
                              openLoginModal()
                              return
                            }
                            toggleBookmark(item)
                          }}
                          className="absolute top-4 right-4 z-10 rounded-full bg-white p-2 shadow-lg transition-all hover:scale-110 hover:shadow-xl"
                          title={item.isBookmarked ? '관심 해제' : '관심 등록'}
                        >
                          <Bookmark
                            className={`h-5 w-5 transition-colors ${
                              item.isBookmarked
                                ? 'text-brand-primary fill-[#6040B0]'
                                : 'text-gray-600 hover:text-gray-900'
                            }`}
                          />
                        </button>
                      }
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Pagination */}
            {!showMap && pagination.totalCount > 0 && Math.ceil(pagination.totalCount / 10) >= 1 && (
              <div className="flex items-center justify-center gap-2 pb-20">
                <button
                  className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-gray-100 disabled:opacity-50"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-5 w-5 text-gray-900" />
                </button>

                {/* Page Numbers */}
                {Array.from({ length: Math.min(5, Math.ceil(pagination.totalCount / 10)) }, (_, i) => {
                  const totalPages = Math.ceil(pagination.totalCount / 10)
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
                      className={`h-8 w-8 cursor-pointer rounded-lg text-sm font-medium transition-colors ${
                        currentPage === pageNum
                          ? 'bg-gray-900 text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                })}

                {currentPage < Math.ceil(pagination.totalCount / 10) - 2 &&
                  Math.ceil(pagination.totalCount / 10) > 5 && (
                    <>
                      <span className="px-2 text-gray-700">...</span>
                      <button
                        onClick={() => handlePageChange(Math.ceil(pagination.totalCount / 10))}
                        className="h-8 w-8 rounded-lg text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
                      >
                        {Math.ceil(pagination.totalCount / 10)}
                      </button>
                    </>
                  )}

                <button
                  className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-gray-100 disabled:opacity-50"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === Math.ceil(pagination.totalCount / 10)}
                >
                  <ChevronLeft className="h-5 w-5 rotate-180 text-gray-900" />
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Floating Map Button - Hide when map is expanded or on package tab */}
      {!showMap && productType !== 'package' && (
        <button
          className="fixed right-1/3 bottom-8 z-40 flex -translate-x-1/2 transform items-center gap-2 rounded-full border border-gray-900 bg-white px-6 py-3 shadow-[0px_0px_1px_0px_rgba(0,0,0,0.02),0px_6px_8px_0px_rgba(0,0,0,0.1),0px_16px_56px_0px_rgba(0,0,0,0.2)] transition-shadow hover:shadow-xl"
          onClick={() => setShowMap(true)}
        >
          <Map className="h-5 w-5" />
          <span className="font-semibold">지도</span>
        </button>
      )}
    </div>
  )
}
