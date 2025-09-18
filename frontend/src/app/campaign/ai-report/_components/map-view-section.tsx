'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import type { AICampaignReport, Media } from '@/lib/server/mockDb'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import { NaverMap, type MapMarker } from '@/components/naver-map'
import { DEFAULT_LOCATIONS } from '@/lib/constants/location'

interface MapViewSectionProps {
  report: AICampaignReport
}

export function MapViewSection({ report }: MapViewSectionProps) {
  const { selectedCategory, isEditMode, deletedMediaIds, isMapExpanded, setMapExpanded } = useAICampaignReportStore()
  const [mediaList, setMediaList] = useState<Media[]>([])
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [selectedMedia, setSelectedMedia] = useState<string | null>(null)
  const [zoomLevel, setZoomLevel] = useState(14)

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

  // 추천된 미디어 중 삭제되지 않은 것만 필터링
  const recommendedMedia = mediaList.filter((media) =>
    report.recommendedMedia.some((rec) => rec.mediaId === media.id) &&
    !deletedMediaIds.has(media.id) // 삭제된 매체 제외
  )

  // 카테고리 필터링
  const filteredMedia = recommendedMedia.filter((media) => {
    if (selectedCategory === 'all') return true
    return media.category === selectedCategory
  })

  // 네이버 지도용 마커 데이터 변환
  const mapMarkers: MapMarker[] = filteredMedia.map((media) => {
    // 가격을 백만원 단위로 변환
    const priceInMillion = Math.round(media.price / 1000000)
    const priceText = priceInMillion > 0 ? `${priceInMillion}백만원` : `${media.price.toLocaleString()}원`

    return {
      id: media.id,
      lat: media.location.lat,
      lng: media.location.lng,
      title: media.name,
      exposureInfo: media.exposureInfo || '20초 (1일 100회)', // 노출 정보
      price: `${priceText}/${media.priceUnit === 'month' ? '월' : media.priceUnit}`, // 가격 정보
      imageUrl: media.imageUrl,
    }
  })

  // 지도 중심점 계산 (추천 미디어들의 평균 위치)
  const mapCenter = mapMarkers.length > 0
    ? {
        lat: mapMarkers.reduce((sum, m) => sum + m.lat, 0) / mapMarkers.length,
        lng: mapMarkers.reduce((sum, m) => sum + m.lng, 0) / mapMarkers.length,
      }
    : DEFAULT_LOCATIONS.GANGNAM_STATION

  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(prev + 1, 18))
  }

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(prev - 1, 10))
  }

  const handleExpand = () => {
    // 수정 모드에서는 동작하지 않음
    if (!isEditMode) {
      setMapExpanded(true)
    }
  }

  const handleClose = () => {
    setMapExpanded(false)
  }

  const handleMarkerClick = (marker: MapMarker) => {
    setSelectedMedia(marker.id)
  }

  return (
    <div className={`relative w-full ${isMapExpanded ? 'h-full' : ''}`}>
      <div className={`${isMapExpanded ? 'h-full min-h-[600px]' : 'h-[400px] sm:h-[500px] md:h-[600px] lg:h-[720px]'} w-full ${isMapExpanded ? '' : 'xl:w-[853px]'} rounded-[24px] overflow-hidden relative`}>
        {/* 네이버 지도 */}
        <NaverMap
          width="100%"
          height="100%"
          center={mapCenter}
          zoom={zoomLevel}
          markers={mapMarkers}
          onMarkerClick={!isEditMode ? handleMarkerClick : undefined} // 수정 모드에서 클릭 비활성화
          className="rounded-[24px]"
        />

        {/* 지도 컨트롤 - Figma 디자인과 동일 */}
        <div className="absolute top-4 right-4 flex flex-col gap-4">
          <button
            onClick={isMapExpanded ? handleClose : handleExpand}
            disabled={isEditMode} // 수정 모드에서 비활성화
            className={`w-10 h-10 bg-white rounded-[100px] shadow-[0px_0px_4px_0px_rgba(0,0,0,0.25)] flex items-center justify-center ${
              isEditMode
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:bg-gray-50'
            }`}
          >
            {isMapExpanded ? (
              <X className="w-5 h-5" />
            ) : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4" stroke="#111111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
          </button>

          <div className="flex flex-col w-10 bg-white rounded-[100px] shadow-[0px_0px_4px_0px_rgba(0,0,0,0.25)] overflow-hidden">
            <button
              onClick={handleZoomIn}
              className="h-10 flex items-center justify-center hover:bg-gray-50 border-b border-[#E5E5EC]"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M12 5v14M5 12h14" stroke="#111111" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </button>
            <button
              onClick={handleZoomOut}
              className="h-10 flex items-center justify-center hover:bg-gray-50"
            >
              <div className="w-[8.889px] h-[1.111px] bg-[#111111] rounded-[500px]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}