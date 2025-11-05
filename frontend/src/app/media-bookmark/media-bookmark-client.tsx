'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import Image from 'next/image'
import { Bookmark } from 'lucide-react'
import { MediaCard } from '@/components/MediaCard'
import { useV1MediasBookmarkMediaListListQuery } from '@/generated/swagger/MediaBookmark/MediaBookmark.query'
import { V1MediasBookmarkMediaListListParamsMediaCategoryEnumType } from '@/generated/swagger/@types/data-contracts'
import { useBookmarks } from '@/hooks/use-bookmarks'
import { formatPrice } from '@/lib/utils/price'

export default function MediaBookmarkClient() {
  const router = useRouter()
  const { toggleBookmark } = useBookmarks()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<V1MediasBookmarkMediaListListParamsMediaCategoryEnumType>('billboard')

  // API 호출로 북마크 데이터 가져오기
  const { data, isLoading, error, refetch } = useV1MediasBookmarkMediaListListQuery({
    variables: {
      query: {
        media_category: selectedCategory,
        name: searchQuery || undefined,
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
    price: media.min_price,
    priceUnit: media.period_type,
    category: media.media_category,
    // TODO: 백엔드에서 image_url 필드 추가 예정
    imageUrl: (media as any).image_url || undefined,
  })) || []

  // Media categories for tabs (지하철 제외)
  const mediaCategories = [
    { key: 'billboard' as V1MediasBookmarkMediaListListParamsMediaCategoryEnumType, label: '전광판 광고' },
    { key: 'bus' as V1MediasBookmarkMediaListListParamsMediaCategoryEnumType, label: '버스정류장 광고' },
    { key: 'elevator' as V1MediasBookmarkMediaListListParamsMediaCategoryEnumType, label: '아파트 엘리베이터 광고' },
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
                onClick={() => setSelectedCategory(category.key)}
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
                  window.open(`/media-detail/${item.id}?type=${item.category}`, '_blank')
                }
                onImageClick={() => window.open(`/media-detail/${item.id}?type=${item.category}`, '_blank')}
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
      </main>
    </div>
  )
}
