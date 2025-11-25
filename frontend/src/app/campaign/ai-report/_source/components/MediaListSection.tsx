'use client'

import { useState, useEffect } from 'react'
import { MediaCard } from '@/components/MediaCard'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import type { AICampaignReport, Media } from '@/types/entities'

interface MediaListSectionProps {
  report: AICampaignReport
}

export function MediaListSection({ report }: MediaListSectionProps) {
  const {
    selectedCategory,
    mediaQuantities,
    updateMediaQuantity,
    deletedMediaIds,
    isEditMode,
    deleteMedia,
    canDeleteMedia,
  } = useAICampaignReportStore()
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
  const recommendedMedia = mediaList.filter(
    (media) =>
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-x-[30px] lg:gap-y-[30px]">
        {filteredMedia.map((media) => {
          const quantity = mediaQuantities[media.id] || 1

          return (
            <MediaCard
              key={media.id}
              variant="ai-report"
              media={{
                id: media.id,
                name: media.name,
                imageUrl: media.imageUrl,
                price: media.price,
                priceUnit: media.priceUnit,
                exposureInfo: media.exposureInfo,
                location: media.location,
                category: media.category,
                quantity,
              }}
              isEditMode={isEditMode}
              showActions={report.status === 'planning'} // planning 상태에서만 액션(삭제) 버튼 표시
              canDelete={canDeleteMedia() && report.status === 'planning'}
              onDelete={(id) => deleteMedia(id)}
              showPrice={true}
              showQuantity={true}
              minQuantity={1}
              maxQuantity={12}
              quantityDisabled={report.status !== 'planning'}
              onQuantityChange={updateMediaQuantity}
              onImageClick={(mediaId) => {
                if (!isEditMode) window.location.href = `/media-detail/${mediaId}?type=${media.category}`
              }}
            />
          )
        })}
      </div>

      {filteredMedia.length === 0 && (
        <div className="py-12 text-center text-gray-500">
          선택된 카테고리에 해당하는 추천 매체가 없습니다.
        </div>
      )}
    </div>
  )
}
