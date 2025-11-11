'use client'

import { useMemo, useEffect, useState } from 'react'
import { NaverMap } from '@/components/map/core/naver-map'
import { useMapMarkers } from '@/components/map/hooks/use-map-markers'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import type { MapMarker } from '@/components/map/types'

interface CampaignMedia {
  id: string
  name: string
  location: {
    latitude: number
    longitude: number
    address: string
  }
  category: string
  impressions?: {
    daily: number
    monthly: number
  }
  pricing?: {
    monthly: number
    discount?: number
  }
  images?: string[]
  detailUrl?: string
}

interface CampaignReport {
  id: string
  title: string
  media: CampaignMedia[]
  categories?: string[]
}

interface CampaignMapProps {
  report: CampaignReport
  onMediaSelect?: (mediaId: string) => void
  className?: string
  expandable?: boolean
}

/**
 * 캠페인 페이지 전용 지도 컴포넌트
 * 캠페인에 포함된 미디어를 카테고리별로 필터링하여 표시
 *
 * @example
 * ```tsx
 * <CampaignMap
 *   report={campaignReport}
 *   onMediaSelect={handleMediaSelect}
 * />
 * ```
 */
export function CampaignMap({
  report,
  onMediaSelect,
  className,
  expandable = true,
}: CampaignMapProps) {
  const { deletedMediaIds, isEditMode, isMapExpanded, setMapExpanded } = useAICampaignReportStore()
  const [mapInstance, setMapInstance] = useState<naver.maps.Map | null>(null)

  // 캠페인 미디어를 마커로 변환
  const transformMediaToMarker = useMemo(() => {
    return (item: CampaignMedia): MapMarker => ({
      id: item.id,
      lat: item.location.latitude,
      lng: item.location.longitude,
      title: item.name,
      content: item.location.address,
      category: item.category,
      // exposureInfo 제거: 실제 노출 데이터를 제공하지 않음
      price: item.pricing?.monthly
        ? `월 ${(item.pricing.monthly / 10000).toLocaleString()}만원`
        : undefined,
      imageUrl: item.images?.[0],
      detailUrl: item.detailUrl,
      metadata: {
        mediaId: item.id,
        category: item.category,
        detailUrl: item.detailUrl,
      },
    })
  }, [])

  const { markers } = useMapMarkers({
    data: report.media,
    transform: transformMediaToMarker,
  })

  // 삭제된 미디어 필터링 (편집 모드일 때)
  const filteredMarkers = useMemo(() => {
    if (!isEditMode || !deletedMediaIds.size) return markers
    return markers.filter((marker) => !deletedMediaIds.has(marker.id))
  }, [markers, isEditMode, deletedMediaIds])

  const handleMarkerClick = (marker: MapMarker) => {
    if (onMediaSelect) {
      onMediaSelect(marker.id)
    }
  }

  // 지도 중심점 계산
  const mapCenter = useMemo(() => {
    if (filteredMarkers.length === 0) {
      return { lat: 37.5665, lng: 126.978 } // 서울 시청 기본 위치
    }
    const avgLat = filteredMarkers.reduce((sum, m) => sum + m.lat, 0) / filteredMarkers.length
    const avgLng = filteredMarkers.reduce((sum, m) => sum + m.lng, 0) / filteredMarkers.length
    return { lat: avgLat, lng: avgLng }
  }, [filteredMarkers])

  // 마커에 맞춰 지도 영역 자동 조정 (MediaListMap과 동일한 로직)
  useEffect(() => {
    if (mapInstance && filteredMarkers.length > 0) {
      const validMarkers = filteredMarkers.filter((m) => m.lat !== 0 && m.lng !== 0)

      if (validMarkers.length > 0) {
        // 모든 마커를 포함하는 영역 계산
        const bounds = new (window as any).naver.maps.LatLngBounds()

        validMarkers.forEach((marker) => {
          bounds.extend(new (window as any).naver.maps.LatLng(marker.lat, marker.lng))
        })

        // 지도를 해당 영역에 맞춤
        mapInstance.fitBounds(bounds, {
          top: 80,
          right: 80,
          bottom: 80,
          left: 80,
        })

        console.log('[CampaignMap] fitBounds 적용 - 마커 수:', validMarkers.length)
      }
    }
  }, [filteredMarkers, mapInstance])

  // 확대 핸들러 - Store 사용
  const handleExpand = () => {
    if (!isEditMode) {
      setMapExpanded(!isMapExpanded)
    }
  }

  return (
    <div className={`relative h-full w-full ${className || ''}`}>
      <NaverMap
        markers={filteredMarkers}
        center={mapCenter}
        zoom={14}
        onMarkerClick={handleMarkerClick}
        showControls // NaverMap 자체 컨트롤 사용 (확장 버튼 포함)
        onExpand={expandable && !isEditMode ? handleExpand : undefined}
        isExpanded={isMapExpanded}
        width="100%"
        height="100%"
        onMapReady={setMapInstance}
      />
    </div>
  )
}
