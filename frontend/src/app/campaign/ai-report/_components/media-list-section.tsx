'use client'

import { useState, useEffect } from 'react'
import { MediaCard } from './media-card'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import type { AICampaignReport, Media } from '@/lib/server/mockDb'

interface MediaListSectionProps {
  report: AICampaignReport
}

export function MediaListSection({ report }: MediaListSectionProps) {
  const { selectedCategory, mediaQuantities, updateMediaQuantity, deletedMediaIds } = useAICampaignReportStore()
  const [mediaList, setMediaList] = useState<Media[]>([])

  useEffect(() => {
    // 실제로는 API를 통해 media 정보를 가져와야 함
    fetchMediaData()
  }, [report])

  const fetchMediaData = async () => {
    try {
      const response = await fetch('/api/media')
      const data = await response.json()
      setMediaList(data.data || [])
    } catch (error) {
      console.error('Failed to fetch media:', error)
    }
  }

  // 추천된 미디어만 필터링 (삭제된 매체 제외)
  const recommendedMedia = mediaList.filter((media) =>
    report.recommendedMedia.some((rec) => rec.mediaId === media.id) &&
    !deletedMediaIds.has(media.id)
  )

  // 카테고리 필터링
  const filteredMedia = recommendedMedia.filter((media) => {
    if (selectedCategory === 'all') return true
    return media.category === selectedCategory
  })


  return (
    <div className="relative">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-x-[30px] lg:gap-y-[30px]">
        {filteredMedia.map((media) => {
          const quantity = mediaQuantities[media.id] || 1

          return (
            <MediaCard
              key={media.id}
              media={media}
              quantity={quantity}
              onQuantityChange={updateMediaQuantity}
              reportStatus={report.status}
            />
          )
        })}
      </div>

      {filteredMedia.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          선택된 카테고리에 해당하는 추천 매체가 없습니다.
        </div>
      )}
    </div>
  )
}