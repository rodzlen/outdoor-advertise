'use client'

import { useState, useEffect, useMemo } from 'react'
import type { AICampaignReport, Media } from '@/lib/server/mockDb'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import { CampaignMap } from '@/domains/campaign/components/campaign-map'

interface MapViewSectionProps {
  report: AICampaignReport
}

export function MapViewSection({ report }: MapViewSectionProps) {
  const { isMapExpanded } = useAICampaignReportStore()
  const [mediaList, setMediaList] = useState<Media[]>([])
  const [selectedMedia, setSelectedMedia] = useState<string | null>(null)

  useEffect(() => {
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

  // CampaignMap에 전달할 리포트 데이터 준비
  const campaignMapReport = useMemo(() => {
    // 추천된 미디어 필터링
    const recommendedMedia = mediaList.filter((media) =>
      report.recommendedMedia.some((rec) => rec.mediaId === media.id)
    )

    // CampaignMap이 기대하는 형식으로 변환
    const transformedMedia = recommendedMedia.map((media) => ({
      id: media.id,
      name: media.name,
      location: {
        latitude: media.location.lat,
        longitude: media.location.lng,
        address: media.location.address || ''
      },
      category: media.category,
      impressions: {
        daily: parseInt(media.exposureInfo?.match(/\d+/)?.[0] || '0') * 100,
        monthly: parseInt(media.exposureInfo?.match(/\d+/)?.[0] || '0') * 100 * 30
      },
      pricing: {
        monthly: media.price
      },
      images: media.imageUrl ? [media.imageUrl] : undefined
    }))

    return {
      id: report.id,
      title: report.campaignName || '캠페인',
      media: transformedMedia,
      categories: Array.from(new Set(transformedMedia.map(m => m.category)))
    }
  }, [mediaList, report])

  const handleMediaSelect = (mediaId: string) => {
    setSelectedMedia(mediaId)
  }

  return (
    <div className={`relative w-full ${isMapExpanded ? 'h-full' : ''}`}>
      <div className={`${isMapExpanded ? 'h-full min-h-[400px] sm:min-h-[500px] lg:min-h-[600px]' : 'h-[300px] sm:h-[400px] md:h-[450px] lg:h-[500px] xl:h-[550px]'} w-full`}>
        <CampaignMap
          report={campaignMapReport}
          onMediaSelect={handleMediaSelect}
          className="h-full"
        />
      </div>
    </div>
  )
}