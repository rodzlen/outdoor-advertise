'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import Image from 'next/image'
import { ChevronLeft, Map, Search, ChevronDown, Bookmark } from 'lucide-react'
import { LocationFilter } from '@/components/LocationFilter'
import type { MediaCategory, Location } from '@/lib/server/mockDb'
import type { MediaListResponse } from '@/lib/api/services/mediaService'
import { locationsService } from '@/lib/api/services/locationsService'

interface MediaListClientProps {
  initialData: MediaListResponse
  cities: Location[]
  districts: Location[]
  mediaType: MediaCategory
  currentPage: number
  selectedCity?: string
  selectedDistrict?: string
}

export default function MediaListClient({
  initialData,
  cities,
  districts,
  mediaType,
  currentPage,
  selectedCity,
  selectedDistrict
}: MediaListClientProps) {
  const router = useRouter()
  const [currentDistricts, setCurrentDistricts] = useState<Location[]>(districts)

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

  useEffect(() => {
    // 선택된 시/도가 변경되면 구 목록을 업데이트
    if (selectedCity) {
      locationsService.getDistricts(selectedCity).then(response => {
        setCurrentDistricts(response.data)
      })
    } else {
      setCurrentDistricts([])
    }
  }, [selectedCity])

  const handleLocationChange = (type: 'city' | 'district', locationId: string | null) => {
    const params = new URLSearchParams()
    params.set('type', mediaType)

    if (type === 'city') {
      if (locationId) {
        params.set('city', locationId)
        // 시/도가 변경되면 구 선택 초기화
      } else {
        // 전체 선택시 city, district 모두 제거
      }
    } else if (type === 'district') {
      if (selectedCity) params.set('city', selectedCity)
      if (locationId) {
        params.set('district', locationId)
      }
    }

    router.push(`/media-list?${params.toString()}`)
  }

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams()
    params.set('type', mediaType)
    if (selectedCity) params.set('city', selectedCity)
    if (selectedDistrict) params.set('district', selectedDistrict)
    params.set('page', page.toString())
    router.push(`/media-list?${params.toString()}`)
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 w-full">
        {/* Category Tabs */}
        <div className="border-b border-gray-200">
          <div className="container mx-auto">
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
          <div className="container mx-auto">
            <div className="flex items-center justify-between gap-4 py-4">
              {/* Location Filters */}
              <div className="flex items-center gap-3">
                <LocationFilter
                  locations={[{ id: 'kr', name: '대한민국 전 지역', type: 'country', displayOrder: 0 }]}
                  selectedLocation={!selectedCity ? 'kr' : undefined}
                  onChange={() => handleLocationChange('city', null)}
                  placeholder="대한민국 전 지역"
                />
                <LocationFilter
                  locations={cities}
                  selectedLocation={selectedCity}
                  onChange={(id) => handleLocationChange('city', id)}
                  placeholder="시/도 선택"
                />
                {selectedCity && (
                  <LocationFilter
                    locations={currentDistricts}
                    selectedLocation={selectedDistrict}
                    onChange={(id) => handleLocationChange('district', id)}
                    placeholder="구/군 선택"
                  />
                )}
              </div>

              {/* Search Bar */}
              <div className="hidden lg:flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-full min-w-[360px]">
                <Search className="w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder={`${getMediaTitle()} 광고 검색`}
                  className="flex-1 outline-none text-gray-700 placeholder-gray-400"
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto py-8">
        {/* Page Title */}
        <div className="mb-6">
          <h2 className="text-2xl lg:text-3xl font-bold text-gray-900">{getMediaTitle()} 광고</h2>
          <p className="mt-2 text-sm text-gray-600">총 {initialData.total}개의 매체</p>
        </div>

        {/* Media Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 mb-20">
          {initialData.data.map((item) => (
            <div
              key={item.id}
              className="group cursor-pointer"
              onClick={() => router.push(`/media-detail/${item.id}`)}
            >
              <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100 mb-4">
                <Image
                  src={item.imageUrl || '/api/placeholder/400/300'}
                  alt={item.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                />

                {/* Bookmark Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    // Handle bookmark toggle
                  }}
                  className="absolute top-4 right-4 p-2 bg-white rounded-full shadow-lg hover:shadow-xl transition-shadow"
                >
                  <Bookmark className="w-5 h-5" />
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
                    <span className="font-bold text-base ml-0.5">
                      {item.priceUnit === 'month' ? '원/월' : item.priceUnit === 'week' ? '원/주' : '원/일'}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        {initialData.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pb-20">
            <button
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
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
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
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
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === initialData.totalPages}
            >
              <ChevronLeft className="w-5 h-5 text-gray-900 rotate-180" />
            </button>
          </div>
        )}
      </main>

      {/* Floating Map Button */}
      <button
        className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-40 flex items-center gap-2 px-6 py-3 bg-white rounded-full shadow-[0px_0px_1px_0px_rgba(0,0,0,0.02),0px_6px_8px_0px_rgba(0,0,0,0.1),0px_16px_56px_0px_rgba(0,0,0,0.2)] border border-gray-900 hover:shadow-xl transition-shadow"
        onClick={() => router.push('/media-map')}
      >
        <Map className="w-5 h-5" />
        <span className="font-semibold">지도</span>
      </button>
    </div>
  )
}