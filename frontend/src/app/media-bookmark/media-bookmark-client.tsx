'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import Image from 'next/image'
import { ChevronLeft, Bookmark, Search } from 'lucide-react'
import { MediaCard } from '@/components/MediaCard'
import { bookmarkService, type BookmarkedMedia } from '@/lib/services/bookmark-service'
import { useBookmarks } from '@/hooks/use-bookmarks'
import type { MediaCategory } from '@/types/entities'

export default function MediaBookmarkClient() {
  const router = useRouter()
  const { toggleBookmark, bookmarkCount } = useBookmarks()
  const [bookmarkedMedia, setBookmarkedMedia] = useState<BookmarkedMedia[]>(() => {
    // 초기값을 localStorage에서 바로 가져오기
    if (typeof window !== 'undefined') {
      return bookmarkService.getAllBookmarks()
    }
    return []
  })
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<MediaCategory>('billboard')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // 초기 로딩 완료
    setIsLoading(false)
  }, [])

  useEffect(() => {
    // Load bookmarked media from localStorage when bookmark count changes
    const bookmarks = bookmarkService.getAllBookmarks()
    setBookmarkedMedia(bookmarks)
  }, [bookmarkCount]) // Re-render when bookmark count changes

  const handleRemoveBookmark = (media: BookmarkedMedia) => {
    // Create a media object for toggleBookmark
    const mediaObject = {
      id: media.id,
      name: media.name,
      category: media.category as MediaCategory,
      location: {
        lat: 0,
        lng: 0,
        address: media.location.address,
        district: media.location.district,
        city: media.location.city,
      },
      price: media.price,
      priceUnit: media.priceUnit as 'day' | 'week' | 'month',
      availability: 'available' as const,
      imageUrl: media.imageUrl,
      specifications: {},
    }
    toggleBookmark(mediaObject)

    // Update local state
    setBookmarkedMedia((prev) => prev.filter((b) => b.id !== media.id))
  }

  // 가격 포맷은 공통 MediaCard에서 처리하므로 이 파일에서는 유틸 사용 또는 표시 없음

  const getCategoryLabel = (category?: string) => {
    switch (category) {
      case 'billboard':
        return '전광판'
      case 'subway':
        return '지하철'
      case 'busStop':
        return '버스 정류장'
      case 'apartment':
        return '아파트 엘리베이터'
      default:
        return '기타'
    }
  }

  // Filter bookmarked media based on search query and category
  const filteredMedia = bookmarkedMedia.filter((media) => {
    // Category filter
    if (media.category !== selectedCategory) {
      return false
    }

    // Search filter
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      media.name.toLowerCase().includes(query) ||
      media.location.district?.toLowerCase().includes(query) ||
      media.location.city?.toLowerCase().includes(query) ||
      media.location.address.toLowerCase().includes(query)
    )
  })

  // Media categories for tabs
  const mediaCategories = [
    { key: 'billboard', label: '전광판 광고' },
    { key: 'subway', label: '지하철 광고' },
    { key: 'busStop', label: '버스정류장 광고' },
    { key: 'apartment', label: '아파트 엘리베이터 광고' },
  ]

  return (
    <div className="min-h-screen bg-white">
      {/* Header with Category Tabs */}
      <header className="bg-white pt-5">
        <div className="container mx-auto max-w-full">
          <div className="scrollbar-hide flex items-center gap-4 overflow-x-auto">
            {mediaCategories.map((category) => (
              <button
                key={category.key}
                onClick={() => setSelectedCategory(category.key as MediaCategory)}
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
        {isLoading ? (
          // Loading State
          <div className="flex items-center justify-center py-20">
            <div className="text-gray-500">로딩 중...</div>
          </div>
        ) : filteredMedia.length === 0 ? (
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
            {filteredMedia.map((item) => (
              <MediaCard
                key={item.id}
                variant="bookmark-grid"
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
                onClick={() =>
                  window.open(`/media-detail/${item.id}?type=${item.category}`, '_blank')
                }
                onImageClick={() => window.open(`/media-detail/${item.id}`, '_blank')}
                overlay={
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleRemoveBookmark(item)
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
      </main>
    </div>
  )
}
