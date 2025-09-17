'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import Image from 'next/image'
import { ChevronLeft, Bookmark, Search, Trash2 } from 'lucide-react'
import { bookmarkService, type BookmarkedMedia } from '@/lib/services/bookmark-service'
import { useBookmarks } from '@/hooks/use-bookmarks'
import type { MediaCategory } from '@/lib/server/mockDb'

export default function MediaBookmarkClient() {
  const router = useRouter()
  const { toggleBookmark, bookmarkCount } = useBookmarks()
  const [bookmarkedMedia, setBookmarkedMedia] = useState<BookmarkedMedia[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    // Load bookmarked media from localStorage
    const bookmarks = bookmarkService.getAllBookmarks()
    setBookmarkedMedia(bookmarks)
  }, [bookmarkCount]) // Re-render when bookmark count changes

  const handleRemoveBookmark = (media: BookmarkedMedia) => {
    // Create a media object for toggleBookmark
    const mediaObject = {
      id: media.id,
      name: media.name,
      type: 'digital' as const,
      category: media.category as MediaCategory | undefined,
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
    setBookmarkedMedia(prev => prev.filter(b => b.id !== media.id))
  }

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

  const getCategoryLabel = (category?: string) => {
    switch(category) {
      case 'billboard': return '전광판'
      case 'subway': return '지하철'
      case 'busStop': return '버스 정류장'
      case 'apartment': return '아파트 엘리베이터'
      default: return '기타'
    }
  }

  // Filter bookmarked media based on search query
  const filteredMedia = bookmarkedMedia.filter(media => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return media.name.toLowerCase().includes(query) ||
           media.location.district?.toLowerCase().includes(query) ||
           media.location.city?.toLowerCase().includes(query) ||
           media.location.address.toLowerCase().includes(query)
  })

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="container mx-auto">
          <div className="flex items-center justify-between h-16 px-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.back()}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h1 className="text-xl font-semibold">관심 매체</h1>
            </div>

            {/* Search Bar */}
            <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-full min-w-[360px]">
              <Search className="w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="관심 매체 검색"
                className="flex-1 bg-transparent outline-none text-gray-700 placeholder-gray-400"
              />
            </div>

            <div className="text-sm text-gray-500">
              총 {filteredMedia.length}개의 관심 매체
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto py-8 px-4">
        {filteredMedia.length === 0 ? (
          // Empty State
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <Bookmark className="w-10 h-10 text-gray-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              {searchQuery ? '검색 결과가 없습니다' : '아직 관심 매체가 없습니다'}
            </h2>
            <p className="text-gray-500 mb-6 text-center">
              {searchQuery
                ? '다른 검색어를 시도해보세요'
                : '매체를 찾아보고 북마크를 추가해보세요'}
            </p>
            <button
              onClick={() => router.push('/media-search')}
              className="px-6 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
            >
              매체 찾아보기
            </button>
          </div>
        ) : (
          // Media Grid
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
            {filteredMedia.map((item) => (
              <div
                key={item.id}
                className="group relative"
              >
                <div
                  className="cursor-pointer"
                  onClick={() => router.push(`/media-detail/${item.id}`)}
                >
                  <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100 mb-4">
                    <Image
                      src={item.imageUrl || '/api/placeholder/400/300'}
                      alt={item.name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                    />

                    {/* Category Badge */}
                    <div className="absolute top-2 left-2 px-2 py-1 bg-white/90 backdrop-blur rounded-full text-xs font-medium text-gray-700">
                      {getCategoryLabel(item.category)}
                    </div>

                    {/* Remove Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleRemoveBookmark(item)
                      }}
                      className="absolute top-2 right-2 p-2 bg-white/90 backdrop-blur rounded-full hover:bg-white transition-all group/btn"
                      title="북마크 제거"
                    >
                      <Trash2 className="w-4 h-4 text-gray-600 group-hover/btn:text-red-500 transition-colors" />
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
                    <p className="text-xs text-gray-500 mt-1">
                      북마크: {new Date(item.bookmarkedAt).toLocaleDateString('ko-KR')}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}