'use client'

import { useMemo, useState } from 'react'
import { NaverMap } from '@/components/map/core/naver-map'
import type { MapMarker } from '@/components/map/types'

interface MediaDetail {
  media_id: number
  name: string
  address: string
  latitude: number
  longitude: number
  media_types: Array<{ name: string }>
  daily_impressions?: number
  price?: number
  images?: Array<{ image_url: string }>
}

interface MediaDetailMapProps {
  media: MediaDetail
  className?: string
  isExpanded?: boolean
  onExpandChange?: (expanded: boolean) => void
}

/**
 * 미디어 상세 페이지 전용 지도 컴포넌트
 * 단일 미디어 위치를 중심으로 표시
 *
 * @example
 * ```tsx
 * <MediaDetailMap media={mediaDetail} />
 * ```
 */
export function MediaDetailMap({
  media,
  className,
  isExpanded: controlledExpanded,
  onExpandChange,
}: MediaDetailMapProps) {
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
  const marker: MapMarker = useMemo(() => ({
    id: String(media.media_id),
    lat: media.latitude,
    lng: media.longitude,
    title: media.name,
    content: media.address,
    exposureInfo: media.daily_impressions
      ? `일 평균 ${media.daily_impressions.toLocaleString()}회 노출`
      : undefined,
    price: media.price
      ? `월 ${(media.price / 10000).toLocaleString()}만원`
      : undefined,
    imageUrl: media.images?.[0]?.image_url,
  }), [media])

  const center = useMemo(() => ({
    lat: media.latitude,
    lng: media.longitude,
  }), [media.latitude, media.longitude])

  return (
    <div className={`relative w-full h-full ${className || ''}`}>
      <NaverMap
        markers={[marker]}
        center={center}
        zoom={16} // 상세 페이지는 더 가까이 보여줌
        showControls  // 자체 컨트롤 사용
        onExpand={handleExpand}
        isExpanded={isExpanded}
        width="100%"
        height="100%"
      />
    </div>
  )
}