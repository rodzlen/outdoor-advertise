'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { ChevronLeft, Search, Bookmark, X, Map } from 'lucide-react'
import { LocationFilter } from '@/components/LocationFilter'
import type { MediaCategory, Location, Media } from '@/types/entities'
import { MediaListMap } from './_source/components/MediaListMap'
import { MediaListJsonLd } from './_source/components/MediaListJsonLd'
import { MediaCard } from '@/components/MediaCard'
import { useBookmarks } from '@/hooks/use-bookmarks'
import { useAuth } from '@/hooks/use-auth'
import { useAuthModal } from '@/components/ui/modal-v2/hooks/use-auth-modal'
import { useMediaList } from '@/hooks/use-media-list'
import { useV1MediasLocationsRetrieveQuery } from '@/generated/swagger/MediaLocation/MediaLocation.query'
import type { V1MediasLocationsRetrieveParamsEnumType } from '@/generated/swagger/@types/data-contracts'
import { useMobileMenu } from '@/hooks/use-mobile-menu'

interface MediaListClientProps {
  searchParams: {
    type?: MediaCategory
    page?: string
    city?: string
    district?: string
    dong?: string
    q?: string
  }
  locations: Location[] // 폴백용으로 유지
}

export default function MediaListClient({ searchParams, locations }: MediaListClientProps) {
  const router = useRouter()
  const { toggleBookmark } = useBookmarks()
  const { isAuthenticated } = useAuth()
  const { openLoginModal } = useAuthModal()
  const { isMobileMenuOpen, subscribe } = useMobileMenu()

  // 탭 상태 관리 - 로컬 상태 사용
  const [activeTab, setActiveTab] = useState<MediaCategory>(searchParams.type || 'billboard')

  // URL 파라미터 파싱
  const mediaType = activeTab
  // 탭이 변경되면 페이지를 1로 리셋, 같으면 URL의 페이지 사용
  const isTabChanged = mediaType !== (searchParams.type || 'billboard')
  const currentPage = isTabChanged ? 1 : Number(searchParams.page || '1')
  // 탭이 변경되어도 지역 필터는 유지
  const selectedCity = searchParams.city
  const selectedDistrict = searchParams.district
  const selectedDong = searchParams.dong
  const searchQuery = isTabChanged ? '' : searchParams.q || ''

  const [currentDistricts, setCurrentDistricts] = useState<Location[]>([])
  const [currentDongs, setCurrentDongs] = useState<Location[]>([])
  const [searchInput, setSearchInput] = useState(searchQuery)
  const [mobileMenuState, setMobileMenuState] = useState(isMobileMenuOpen)

  // 페이지당 아이템 수 상수
  const ITEMS_PER_PAGE = 30

  // 매체 타입 매핑 (MediaCategory → API enum)
  const mediaTypeMap: Partial<Record<MediaCategory, V1MediasLocationsRetrieveParamsEnumType>> = {
    billboard: 'billboard',
    busStop: 'bus',
    apartment: 'elevator',
  }

  // 매체가 있는 지역만 가져오기
  const { data: locationData, isLoading: isLocationLoading } = useV1MediasLocationsRetrieveQuery({
    variables: {
      mediaCategory: mediaTypeMap[mediaType]!,
    },
    options: {
      enabled: !!mediaTypeMap[mediaType],
      staleTime: 5 * 60 * 1000, // 5분 캐시
      gcTime: 30 * 60 * 1000, // 30분 보관
    },
  })

  // API 응답을 Location[] 형식으로 변환
  const dynamicLocations = useMemo(() => {
    // API 데이터가 없으면 폴백으로 전체 locations 사용
    if (!locationData?.locations) return locations

    const result: Location[] = []

    locationData.locations.forEach((city) => {
      // 시/도 추가
      const cityId = city.city
      result.push({
        id: cityId,
        name: city.city,
        type: 'city',
        parentId: undefined,
        displayOrder: 0,
      })

      city.districts?.forEach((district) => {
        // district가 null인 경우 건너뛰기
        if (!district.district) return

        // 구/군 추가
        const districtId = `${cityId}_${district.district}`
        result.push({
          id: districtId,
          name: district.district,
          type: 'district',
          parentId: cityId,
          displayOrder: 0,
        })

        // 동 추가
        district.towns?.forEach((town) => {
          const dongId = `${districtId}_${town}`
          result.push({
            id: dongId,
            name: town,
            type: 'dong',
            parentId: districtId,
            displayOrder: 0,
          })
        })
      })
    })

    return result
  }, [locationData, locations])

  // 🚀 통합 미디어 훅으로 타입별 데이터 가져오기 - 전체 데이터
  const {
    data: allTransformedData,
    mapData: mediaListData,
    isLoading,
    error,
    refetch,
    pagination: serverPagination,
  } = useMediaList(mediaType, {
    query: {
      // page 파라미터 제거하여 전체 데이터 가져오기
      // size: ITEMS_PER_PAGE, // size도 제거하여 전체 데이터 가져오기
      // 지역 필터 파라미터 추가 (API는 town으로 받음)
      ...(selectedCity && selectedCity !== 'all' && { city: selectedCity }),
      ...(selectedDistrict && { district: selectedDistrict }),
      ...(selectedDong && { town: selectedDong }), // dong → town으로 매핑
      // 검색어 파라미터 추가
      ...(searchQuery && { name: searchQuery }),
    },
    productType: undefined, // 통합 API 사용으로 productType 제거
  })

  // 클라이언트 사이드 페이지네이션 로직
  const totalCount = allTransformedData.length
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE)
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
  const endIndex = startIndex + ITEMS_PER_PAGE
  const transformedData = allTransformedData.slice(startIndex, endIndex)

  // 페이지네이션 객체 업데이트
  const pagination = {
    totalCount,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1,
  }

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

  const handleSearch = useCallback(() => {
    const params = new URLSearchParams()
    params.set('type', mediaType)
    if (selectedCity) params.set('city', selectedCity)
    if (selectedDistrict) params.set('district', selectedDistrict)
    if (selectedDong) params.set('dong', selectedDong)
    if (searchInput.trim()) {
      params.set('q', searchInput.trim())
    }
    router.push(`/media-list?${params.toString()}`)
  }, [mediaType, selectedCity, selectedDistrict, selectedDong, searchInput, router])

  // 시/도 선택 시 구/군 목록 업데이트 - 동적 locations 사용
  useEffect(() => {
    if (selectedCity) {
      const districts = dynamicLocations.filter(
        (loc) => loc.type === 'district' && loc.parentId === selectedCity
      )
      setCurrentDistricts(districts)
    } else {
      setCurrentDistricts([])
      setCurrentDongs([])
    }
  }, [selectedCity, dynamicLocations])

  // 구/군 선택 시 동 목록 업데이트 - 동적 locations 사용
  useEffect(() => {
    if (selectedDistrict && selectedCity) {
      // district name을 복합 ID로 변환하여 동 찾기
      const districtId = `${selectedCity}_${selectedDistrict}`
      const dongs = dynamicLocations.filter(
        (loc) => loc.type === 'dong' && loc.parentId === districtId
      )
      setCurrentDongs(dongs)
    } else {
      setCurrentDongs([])
    }
  }, [selectedDistrict, selectedCity, dynamicLocations])

  // 로그인 시 미디어 리스트 refetch (북마크 상태 업데이트)
  useEffect(() => {
    if (isAuthenticated) {
      refetch()
    }
  }, [isAuthenticated, refetch])

  // 검색어 입력 후 자동 검색 (debounce)
  useEffect(() => {
    // 탭 변경 시에는 자동 검색하지 않음
    if (isTabChanged) return

    // searchInput이 실제로 변경되었을 때만 실행
    if (searchInput === searchQuery) return

    const timer = setTimeout(() => {
      // 검색어가 변경되었을 때만 실행
      handleSearch()
    }, 300) // 600ms 딜레이

    return () => clearTimeout(timer)
  }, [searchInput, searchQuery, isTabChanged, handleSearch])

  // 패키지 탭 관련 로직 제거 (통합 API 사용)

  const handleLocationChange = (
    type: 'all' | 'city' | 'district' | 'dong',
    locationId: string | null
  ) => {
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
        params.set('district', locationId) // 이제 locationId가 이미 name입니다
      }
      router.push(`/media-list?${params.toString()}`)
    } else if (type === 'dong') {
      if (selectedCity) params.set('city', selectedCity)
      if (selectedDistrict) params.set('district', selectedDistrict)
      if (locationId) {
        params.set('dong', locationId) // 이제 locationId가 이미 name입니다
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

  // handleProductTypeChange 제거 (통합 API 사용으로 불필요)

  // 모바일 메뉴 상태 구독
  useEffect(() => {
    const unsubscribe = subscribe((isOpen) => {
      setMobileMenuState(isOpen)
    })
    return unsubscribe
  }, [subscribe])

  // JSON-LD를 위한 데이터 준비
  const jsonLdItems = transformedData.map((item) => ({
    id: String(item.id),
    name: item.name,
    price: item.price,
    location: item.location,
    imageUrl: item.imageUrl || undefined,
  }))

  return (
    <div className="min-h-screen bg-white">
      {/* 구조화된 데이터 */}
      <MediaListJsonLd
        mediaType={mediaType}
        totalCount={pagination.totalCount}
        items={jsonLdItems}
      />

      {/* Header - Sticky (모바일에서 메뉴 열림 시 완전 숨김) */}
      {!mobileMenuState && (
        <div className="sticky top-20 isolate z-50 bg-white pt-5 transition-all duration-300 ease-out">
          {/* Category Tabs */}
          <div className="container mx-auto max-w-full">
            <div className="scrollbar-hide flex items-center gap-4 overflow-x-auto">
              {mediaCategories.map((category) => (
                <button
                  key={category.key}
                  onClick={() => {
                    setActiveTab(category.key as MediaCategory)
                    // 탭 변경시 검색어 초기화
                    setSearchInput('')
                    // URL도 함께 업데이트하되 스크롤 유지
                    const params = new URLSearchParams()
                    params.set('type', category.key)
                    // 탭 변경시 페이지는 1로 리셋
                    params.set('page', '1')
                    // 지역 필터는 유지
                    if (selectedCity) params.set('city', selectedCity)
                    if (selectedDistrict) params.set('district', selectedDistrict)
                    if (selectedDong) params.set('dong', selectedDong)
                    // 검색어는 URL에서 제거 (q 파라미터 제거)
                    router.replace(`/media-list?${params.toString()}`)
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
                    ...dynamicLocations.filter((loc) => loc.type === 'city'),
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
                    locations={[
                      {
                        id: 'all',
                        name: '전체',
                        type: 'district' as const,
                        displayOrder: 0,
                      },
                      ...currentDistricts,
                    ]}
                    selectedLocation={selectedDistrict || 'all'}
                    onChange={(id) => handleLocationChange('district', id)}
                    placeholder="구/군 선택"
                  />
                )}

                {/* 세 번째 드롭다운: 동 선택 - 구/군 선택 시에만 표시 */}
                {selectedDistrict && (
                  <LocationFilter
                    locations={[
                      {
                        id: 'all',
                        name: '전체',
                        type: 'dong' as const,
                        displayOrder: 0,
                      },
                      ...currentDongs,
                    ]}
                    selectedLocation={selectedDong || 'all'}
                    onChange={(id) => handleLocationChange('dong', id)}
                    placeholder="동 선택"
                  />
                )}

                {/* 단일/패키지 필터 제거 (통합 API 사용) */}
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
                {searchInput && (
                  <button
                    onClick={() => setSearchInput('')}
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-gray-200 hover:bg-gray-300"
                  >
                    <X className="h-3 w-3 text-gray-600" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 구분선 - 화면 전체 너비 (layout의 padding 무시) */}
          <div className="-mx-5 border-b border-gray-200 sm:-mx-20"></div>
        </div>
      )}

      {/* Main Content */}
      <main
        className={`relative container mx-auto max-w-full overflow-hidden ${showMap ? 'py-2' : 'py-8'}`}
        role="main"
        aria-label="매체 리스트"
      >
        {/* 🔄 로딩 상태일 때 콘텐츠 영역만 스켈레톤 */}
        {isLoading || isLocationLoading ? (
          <>
            {/* Page Title Skeleton */}
            <div className="mb-6 animate-pulse">
              <div className="mb-2 h-8 w-40 rounded bg-gray-200"></div>
              <div className="h-4 w-24 rounded bg-gray-200"></div>
            </div>

            {/* Media Grid Skeleton */}
            <div className="mb-20 grid animate-pulse grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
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
                <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">
                  {[selectedCity, selectedDistrict, selectedDong, getMediaTitle()]
                    .filter(Boolean)
                    .join(' ')}{' '}
                  목록
                </h1>
                <p className="mt-2 text-sm text-gray-600">
                  총 {pagination.totalCount || 0}개의 매체
                </p>
              </div>
            )}

            {/* Map and Media Grid Container */}
            <div className={`${showMap ? 'h-[calc(100vh-250px)]' : ''}`}>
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
                    className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-[100px] bg-white shadow-[0px_0px_4px_0px_rgba(0,0,0,0.25)] hover:bg-gray-50"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              )}

              {/* Media Grid - Show when not expanded */}
              {!showMap && (
                <section aria-label="매체 목록">
                  <h2 className="sr-only">매체 목록</h2>
                  <div className="relative z-0 grid grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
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
                          isPackage: item.isPackage,
                        }}
                        showQuantity={false}
                        showActions={false}
                        onClick={() => {
                          const params = new URLSearchParams()
                          params.set('type', mediaType)
                          // is_package 필드 기반으로 동적 productType 결정
                          if (mediaType === 'busStop' || mediaType === 'apartment') {
                            params.set('productType', item.isPackage ? 'package' : 'single')
                          }
                          window.open(`/media-detail/${item.id}?${params.toString()}`, '_blank')
                        }}
                        onImageClick={() => {
                          const params = new URLSearchParams()
                          params.set('type', mediaType)
                          // is_package 필드 기반으로 동적 productType 결정
                          if (mediaType === 'busStop' || mediaType === 'apartment') {
                            params.set('productType', item.isPackage ? 'package' : 'single')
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
                </section>
              )}
            </div>

            {/* Pagination - 지도 확장 시 숨김 */}
            {!showMap &&
              pagination.totalCount > 0 &&
              Math.ceil(pagination.totalCount / ITEMS_PER_PAGE) >= 1 && (
                <div className="flex items-center justify-center gap-2 py-20">
                  <button
                    className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-gray-100 disabled:opacity-50"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-5 w-5 text-gray-900" />
                  </button>

                  {/* Page Numbers */}
                  {Array.from(
                    { length: Math.min(5, Math.ceil(pagination.totalCount / ITEMS_PER_PAGE)) },
                    (_, i) => {
                      const totalPages = Math.ceil(pagination.totalCount / ITEMS_PER_PAGE)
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
                    }
                  )}

                  {currentPage < Math.ceil(pagination.totalCount / ITEMS_PER_PAGE) - 2 &&
                    Math.ceil(pagination.totalCount / ITEMS_PER_PAGE) > 5 && (
                      <>
                        <span className="px-2 text-gray-700">...</span>
                        <button
                          onClick={() =>
                            handlePageChange(Math.ceil(pagination.totalCount / ITEMS_PER_PAGE))
                          }
                          className="h-8 w-8 cursor-pointer rounded-lg text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
                        >
                          {Math.ceil(pagination.totalCount / ITEMS_PER_PAGE)}
                        </button>
                      </>
                    )}

                  <button
                    className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-gray-100 disabled:opacity-50"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === Math.ceil(pagination.totalCount / ITEMS_PER_PAGE)}
                  >
                    <ChevronLeft className="h-5 w-5 rotate-180 text-gray-900" />
                  </button>
                </div>
              )}
          </>
        )}
      </main>

      {/* Floating Map Button - Hide when map is expanded */}
      {!showMap && (
        <button
          className="animate-float fixed bottom-8 left-1/2 z-40 flex transform cursor-pointer items-center gap-2 rounded-full bg-gray-900 px-6 py-3 text-white shadow-[0px_0px_1px_0px_rgba(0,0,0,0.02),0px_6px_8px_0px_rgba(0,0,0,0.1),0px_16px_56px_0px_rgba(0,0,0,0.2)] transition-all hover:bg-black hover:shadow-2xl"
          onClick={() => setShowMap(true)}
        >
          <Map className="h-5 w-5 text-white" />
          <span className="font-semibold">지도</span>
        </button>
      )}
    </div>
  )
}
