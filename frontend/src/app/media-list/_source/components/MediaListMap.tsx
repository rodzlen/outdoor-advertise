'use client'

import { useMemo, useState, useEffect } from 'react'
import { NaverMap } from '@/components/map/core/naver-map'
import { useMapMarkers } from '@/components/map/hooks/use-map-markers'
import type { MapMarker } from '@/components/map/types'

interface Media {
  media_id: number
  name: string
  latitude: number
  longitude: number
  media_types: Array<{ name: string }>
  daily_impressions?: number
  price?: number
  images?: Array<{ image_url: string }>
}

interface MediaListMapProps {
  media: Media[]
  onMediaSelect?: (mediaId: number) => void
  className?: string
  isExpanded?: boolean
  onExpandChange?: (expanded: boolean) => void
}

/**
 * 미디어 리스트 페이지 전용 지도 컴포넌트
 * 여러 미디어 위치를 표시하고 선택 기능 제공
 *
 * @example
 * ```tsx
 * <MediaListMap
 *   media={mediaList}
 *   onMediaSelect={handleMediaSelect}
 * />
 * ```
 */
export function MediaListMap({
  media,
  onMediaSelect,
  className,
  isExpanded: controlledExpanded,
  onExpandChange,
}: MediaListMapProps) {
  // 내부 확장 상태 (외부에서 제어하지 않을 경우)
  const [internalExpanded, setInternalExpanded] = useState(false)
  const isExpanded = controlledExpanded !== undefined ? controlledExpanded : internalExpanded

  const handleExpand = () => {
    if (onExpandChange) {
      onExpandChange(!isExpanded)
    } else {
      setInternalExpanded(!internalExpanded)
    }
  }
  // 미디어 데이터를 마커로 변환
  const transformMediaToMarker = useMemo(() => {
    return (item: Media): MapMarker => ({
      id: String(item.media_id),
      lat: item.latitude,
      lng: item.longitude,
      title: item.name,
      category: item.media_types?.[0]?.name,
      exposureInfo: item.daily_impressions
        ? `일 평균 ${item.daily_impressions.toLocaleString()}회 노출`
        : undefined,
      price: item.price ? `월 ${(item.price / 10000).toLocaleString()}만원` : undefined,
      imageUrl: item.images?.[0]?.image_url,
      metadata: {
        mediaTypes: item.media_types,
        mediaId: item.media_id,
      },
    })
  }, [])

  const { markers } = useMapMarkers({
    data: media,
    transform: transformMediaToMarker,
  })

  const handleMarkerClick = (marker: MapMarker) => {
    const mediaId = marker.metadata?.mediaId
    if (mediaId && onMediaSelect) {
      onMediaSelect(mediaId)
    }
  }

  // 지도 중심점 계산 (좌표가 0인 마커 제외)
  const mapCenter = useMemo(() => {
    const validMarkers = markers.filter((m) => m.lat !== 0 && m.lng !== 0)

    if (validMarkers.length === 0) {
      return { lat: 37.5665, lng: 126.978 } // 서울 시청 기본 위치
    }

    const avgLat = validMarkers.reduce((sum, m) => sum + m.lat, 0) / validMarkers.length
    const avgLng = validMarkers.reduce((sum, m) => sum + m.lng, 0) / validMarkers.length

    return { lat: avgLat, lng: avgLng }
  }, [markers])

  return (
    <div className={`relative h-full w-full ${className || ''}`}>
      <NaverMap
        markers={markers}
        center={mapCenter}
        zoom={13}
        onMarkerClick={handleMarkerClick}
        showControls // 자체 컨트롤 사용
        onExpand={handleExpand}
        isExpanded={isExpanded}
        width="100%"
        height="100%"
      />
    </div>
  )
}
