import { Bookmark, Share2 } from 'lucide-react'
import type { Media, MediaCategory } from '@/types/entities'

interface MediaInfoProps {
  media: Media
  isBookmarked: boolean
  onToggleBookmark: () => void
  onShare: () => void
  onShowDetail: () => void
  category?: MediaCategory
  busStopItems?: Array<{ bus_stop_code: number; bus_stop_name: string }>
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
      <div className="flex items-start justify-between mb-4">
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-[28px] font-normal text-neutral-800 mb-2">
            {media.name}
          </h1>
          <p className="text-base sm:text-lg text-neutral-800">
            {category === 'busStop' && busStopItems.length > 0
              ? `정류소 코드: ${busStopItems.map(item => item.bus_stop_code).join(', ')}`
              : media.location.address}
          </p>
        </div>
      </div>

      {/* Description */}
      <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed mb-4">
        {media.description ||
          '테헤란로와 영동대로가 교차하는 삼성역 사거리에 위치, 하루 약 100만 명의 유동인구가 오가는 독보적인 입지를 자랑합니다. 강남 비즈니스 중심지에서 최고의 광고 효과를 경험하세요.'}
      </p>

      {/* Detail Info Link */}
      <button
        onClick={onShowDetail}
        className="text-xs sm:text-sm text-neutral-800 underline mb-6 hover:text-gray-700 transition-colors"
      >
        광고 상세 정보
      </button>

      {/* Action Buttons below Detail Info */}
      <div className="flex gap-2 mb-8">
        <button
          onClick={onToggleBookmark}
          className="w-10 h-10 rounded-full border border-neutral-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
          aria-label={isBookmarked ? '북마크 해제' : '북마크 추가'}
        >
          <Bookmark
            className={`w-5 h-5 ${
              isBookmarked ? 'fill-brand-primary text-brand-primary' : 'text-gray-600'
            }`}
          />
        </button>
        <button
          onClick={onShare}
          className="w-10 h-10 rounded-full border border-neutral-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
          aria-label="공유하기"
        >
          <Share2 className="w-5 h-5 text-gray-600" />
        </button>
      </div>
    </>
  )
}
