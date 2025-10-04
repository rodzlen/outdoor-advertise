'use client'

import { MediaCard, type MediaCardProps } from './media-card'
import type { MediaItem, MediaFilter, CampaignFeatures } from '@/types/campaign'

export interface MediaListProps {
  media: MediaItem[]
  filter?: MediaFilter
  features?: Partial<CampaignFeatures>
  onMediaUpdate?: (mediaId: string, quantity: number) => void
  onMediaDelete?: (mediaId: string) => void
  onMediaSelect?: (mediaId: string) => void
  isEditMode?: boolean
  emptyMessage?: string
  className?: string
  gridCols?: 1 | 2 | 3 | 4 | 5 | 6
  cardProps?: Partial<MediaCardProps>
}

export function MediaList({
  media,
  filter,
  features = {},
  onMediaUpdate,
  onMediaDelete,
  onMediaSelect,
  isEditMode = false,
  emptyMessage = '표시할 미디어가 없습니다.',
  className = '',
  gridCols = 4,
  cardProps = {},
}: MediaListProps) {
  // 필터링 로직
  const filteredMedia = media.filter((item) => {
    if (item.isDeleted) return false

    if (filter) {
      // 카테고리 필터
      if (filter.category && filter.category !== 'all' && item.category !== filter.category) {
        return false
      }

      // 가격 범위 필터
      if (filter.priceRange) {
        const { min, max } = filter.priceRange
        if (item.price < min || item.price > max) {
          return false
        }
      }

      // 위치 필터
      if (filter.location && filter.location.length > 0) {
        const itemLocation = typeof item.location === 'string'
          ? item.location
          : item.location.address
        if (!filter.location.includes(itemLocation)) {
          return false
        }
      }

      // 검색어 필터
      if (filter.searchTerm) {
        const searchLower = filter.searchTerm.toLowerCase()
        const nameMatch = item.name.toLowerCase().includes(searchLower)
        const itemLocation = typeof item.location === 'string'
          ? item.location
          : item.location.address
        const locationMatch = itemLocation.toLowerCase().includes(searchLower)
        if (!nameMatch && !locationMatch) {
          return false
        }
      }
    }

    return true
  })

  // 빈 상태 처리
  if (filteredMedia.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center py-16 ${className}`}>
        <div className="text-gray-400 mb-4">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
            <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
            <path d="M21 15L16 10L4 22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <p className="text-[16px] text-gray-500">{emptyMessage}</p>
      </div>
    )
  }

  // 그리드 클래스 매핑
  const gridColsClass = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
    5: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5',
    6: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6',
  }

  const canDelete = filteredMedia.length > 1

  return (
    <div className={`grid ${gridColsClass[gridCols]} gap-4 sm:gap-6 ${className}`}>
      {filteredMedia.map((item) => (
        <MediaCard
          key={item.id}
          media={item}
          features={features}
          onQuantityChange={onMediaUpdate}
          onDelete={onMediaDelete}
          onSelect={onMediaSelect}
          isEditMode={isEditMode}
          canDelete={canDelete}
          {...cardProps}
        />
      ))}
    </div>
  )
}