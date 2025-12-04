import { Bookmark, Share2 } from 'lucide-react'
import type { Media, MediaCategory } from '@/types/entities'

interface MediaInfoProps {
  media: Media
  isBookmarked: boolean
  onToggleBookmark: () => void
  onShare: () => void
  onShowDetail: () => void
  category?: MediaCategory
  busStopItems?: Array<{ bus_stop_code: string; bus_stop_name: string }>
}

export function MediaInfo({
  media,
  isBookmarked,
  onToggleBookmark,
  onShare,
  onShowDetail,
  category,
  busStopItems = [],
}: MediaInfoProps) {
  return (
    <>
      {/* Header */}
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h1 className="mb-2 text-xl font-normal text-neutral-800 sm:text-2xl lg:text-[28px]">
            {media.name}
          </h1>
          <p className="text-base text-neutral-800 sm:text-lg">
            {category === 'busStop' && busStopItems.length > 0
              ? `정류소 코드: ${busStopItems.map((item) => item.bus_stop_code).join(', ')}`
              : media.location.address}
          </p>
        </div>
      </div>

      {/* Description */}
      <p className="mb-4 text-xs leading-relaxed text-neutral-500 sm:text-sm">
        {media.description || ''}
      </p>

      {/* Detail Info Link */}
      <button
        onClick={onShowDetail}
        className="mb-6 cursor-pointer text-xs text-neutral-800 underline transition-colors hover:text-gray-700 sm:text-sm"
      >
        광고 상세 정보
      </button>

      {/* Action Buttons below Detail Info */}
      <div className="mb-8 flex gap-2">
        <button
          onClick={onToggleBookmark}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-neutral-200 transition-colors hover:bg-gray-50"
          aria-label={isBookmarked ? '북마크 해제' : '북마크 추가'}
        >
          <Bookmark
            className={`h-5 w-5 ${
              isBookmarked ? 'fill-brand-primary text-brand-primary' : 'text-gray-600'
            }`}
          />
        </button>
        <button
          onClick={onShare}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-neutral-200 transition-colors hover:bg-gray-50"
          aria-label="공유하기"
        >
          <Share2 className="h-5 w-5 text-gray-600" />
        </button>
      </div>
    </>
  )
}
