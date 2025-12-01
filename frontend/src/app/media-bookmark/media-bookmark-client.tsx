'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { Bookmark, ChevronLeft, Search } from 'lucide-react'
import { MediaCard } from '@/components/MediaCard'
import { useV1MediasBookmarkMediaListListQuery } from '@/generated/swagger/MediaBookmark/MediaBookmark.query'
import { V1MediasBookmarkMediaListListParamsMediaCategoryEnumType } from '@/generated/swagger/@types/data-contracts'
import { useBookmarks } from '@/hooks/use-bookmarks'
import { formatPrice } from '@/lib/utils/price'

export default function MediaBookmarkClient() {
  const router = useRouter()
  const { toggleBookmark } = useBookmarks()
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<V1MediasBookmarkMediaListListParamsMediaCategoryEnumType>('billboard')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 30 // 페이지당 아이템 수

  // API 호출로 북마크 데이터 가져오기
  const { data, isLoading, error, refetch } = useV1MediasBookmarkMediaListListQuery({
    variables: {
      query: {
        media_category: selectedCategory,
        name: searchQuery || undefined,
        page: currentPage,
        size: pageSize,
      }
    }
  })

  const handleRemoveBookmark = async (mediaId: number) => {
    // API 호출로 북마크 토글
    await toggleBookmark({ id: String(mediaId) } as any)
    
    // 데이터 다시 가져오기
    refetch()
  }


  // API에서 받은 데이터 변환
  const bookmarkedMedia = data?.results?.map(media => ({
    id: media.media_id,
    name: media.name,
    location: {
      city: media.location?.city || '',
      district: media.location?.district || '',
      address: `${media.location?.city || ''} ${media.location?.district || ''} ${media.location?.town || ''}`.trim()
    },
    price: (media as any).min_option?.price || (media as any).min_price || 0,
    priceUnit: media.period_type === '주' ? 'week' : 'month',
    category: media.media_category,
    imageUrl: (media as any).image_url || undefined,
  })) || []

  // Media categories for tabs (지하철 제외)
  const mediaCategories = [
    { key: 'billboard' as V1MediasBookmarkMediaListListParamsMediaCategoryEnumType, label: '전광판 광고' },
    { key: 'bus' as V1MediasBookmarkMediaListListParamsMediaCategoryEnumType, label: '버스정류장 광고' },
    { key: 'elevator' as V1MediasBookmarkMediaListListParamsMediaCategoryEnumType, label: '아파트 엘리베이터 광고' },
  ]

  // 카테고리 변경 시 페이지 초기화
  const handleCategoryChange = (category: V1MediasBookmarkMediaListListParamsMediaCategoryEnumType) => {
    setSelectedCategory(category)
    setCurrentPage(1)
  }

  // 검색 실행 함수
  const handleSearch = useCallback(() => {
    setSearchQuery(searchInput.trim())
    setCurrentPage(1)
  }, [searchInput])

  // 검색어 입력 후 자동 검색 (debounce)
  useEffect(() => {
    const timer = setTimeout(() => {
      // 검색어가 변경되었을 때만 실행
      handleSearch()
    }, 600) // 600ms 딜레이

    return () => clearTimeout(timer)
  }, [searchInput, handleSearch])

  // 페이지 변경 핸들러
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    // 페이지 상단으로 스크롤
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 북마크 카테고리를 매체 상세 페이지 링크로 변환
  const getCategoryDetailUrl = (mediaId: number, category: string): string => {
    switch (category) {
      case 'billboard':
        return `/media-detail/${mediaId}?type=billboard`
      case 'bus':
        return `/media-detail/${mediaId}?type=busStop&productType=single`
      case 'bus_pkg':
        return `/media-detail/${mediaId}?type=busStop&productType=package`
      case 'elevator':
        return `/media-detail/${mediaId}?type=apartment&productType=single`
      case 'elevator_pkg':
        return `/media-detail/${mediaId}?type=apartment&productType=package`
      default:
        return `/media-detail/${mediaId}?type=billboard`
    }
  }

  // 페이지네이션 계산
  const totalCount = data?.count || 0
  const totalPages = Math.ceil(totalCount / pageSize)

  return (
    <div className="min-h-screen bg-white">
      {/* Header with Category Tabs */}
      <header className="bg-white pt-5">
        <div className="container mx-auto max-w-full">
          <div className="scrollbar-hide flex items-center gap-4 overflow-x-auto">
            {mediaCategories.map((category) => (
              <button
                key={category.key}
                onClick={() => handleCategoryChange(category.key)}
                className={`cursor-pointer border-b-2 px-1 py-3 whitespace-nowrap transition-all ${
                  selectedCategory === category.key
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
      </header>

      {/* Main Content */}
      <main className="container mx-auto max-w-full py-8">
        {/* Search Bar */}
        <div className="mb-6 flex justify-end">
          <div className="flex min-w-[300px] items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2">
            <Search className="h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="매체 이름으로 검색..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSearch()
                }
              }}
              className="flex-1 text-gray-700 placeholder-gray-400 outline-none"
            />
          </div>
        </div>
        {isLoading ? (
          // Skeleton Loading State
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 animate-pulse">
            {[...Array(30)].map((_, i) => (
              <div key={i} className="w-full">
                {/* 이미지 스켈레톤 */}
                <div className="w-full aspect-square rounded-2xl sm:rounded-2xl md:rounded-3xl bg-gray-200"></div>
                {/* 텍스트 스켈레톤 */}
                <div className="mt-3 sm:mt-4 md:mt-5 px-1 sm:px-1.5 md:px-2 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-gray-200"></div>
                  <div className="h-3 w-1/2 rounded bg-gray-200"></div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          // Error State
          <div className="flex flex-col items-center justify-center py-20">
            <p className="text-red-600">데이터를 불러오는데 실패했습니다.</p>
          </div>
        ) : bookmarkedMedia.length === 0 ? (
          // Empty State
          <div className="flex flex-col items-center justify-center py-20">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-lg bg-gray-100">
              <Bookmark className="h-10 w-10 text-gray-400" />
            </div>
            <h2 className="mb-2 text-xl font-semibold text-gray-900">
              {searchQuery ? '검색 결과가 없습니다' : '아직 관심 매체가 없습니다'}
            </h2>
            <p className="mb-6 text-center text-gray-500">
              {searchQuery ? '다른 검색어를 시도해보세요' : '찾으러 가볼까요?'}
            </p>
            <button
              onClick={() => router.push('/media-search')}
              className="cursor-pointer rounded-lg bg-gray-900 px-6 py-3 text-white transition-colors hover:bg-gray-800"
            >
              매체 찾기
            </button>
          </div>
        ) : (
          // Media Grid
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {bookmarkedMedia.map((item) => (
              <MediaCard
                key={item.id}
                variant="bookmark-grid"
                media={{
                  id: String(item.id),
                  name: item.name,
                  imageUrl: item.imageUrl || '/api/placeholder/400/300',
                  price: item.price,
                  priceUnit: item.priceUnit as 'day' | 'week' | 'month',
                  location: item.location,
                }}
                showQuantity={false}
                showActions={false}
                onClick={() =>
                  window.open(getCategoryDetailUrl(item.id, item.category), '_blank')
                }
                onImageClick={() => window.open(getCategoryDetailUrl(item.id, item.category), '_blank')}
                overlay={
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleRemoveBookmark(item.id)
                    }}
                    className="absolute top-4 right-4 z-10 rounded-full bg-white p-2 shadow-lg transition-all hover:scale-110 hover:shadow-xl"
                    title="관심 매체에서 제거"
                  >
                    <Bookmark className="text-brand-primary h-5 w-5 fill-[#6040B0]" />
                  </button>
                }
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {!isLoading && !error && totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pb-20 pt-10">
            <button
              className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-gray-100 disabled:opacity-50"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-5 w-5 text-gray-900" />
            </button>

            {/* Page Numbers */}
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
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

            {currentPage < totalPages - 2 && totalPages > 5 && (
              <>
                <span className="px-2 text-gray-700">...</span>
                <button
                  onClick={() => handlePageChange(totalPages)}
                  className="h-8 w-8 rounded-lg text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
                >
                  {totalPages}
                </button>
              </>
            )}

            <button
              className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-gray-100 disabled:opacity-50"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <ChevronLeft className="h-5 w-5 rotate-180 text-gray-900" />
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
