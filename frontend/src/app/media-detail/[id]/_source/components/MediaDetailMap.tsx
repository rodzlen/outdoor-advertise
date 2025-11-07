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
  additionalLocations?: Array<{
    id: string
    name: string
    lat: number
    lng: number
  }>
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
  additionalLocations = [],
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

  // 메인 마커 + 추가 마커들 생성
  const allMarkers: MapMarker[] = useMemo(() => {
    // 메인 위치 마커
    const mainMarker: MapMarker = {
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
      category: 'main', // 메인 마커 구분
    }

    // 추가 위치 마커들 (패키지 상품의 경우)
    const additionalMarkers: MapMarker[] = additionalLocations.map((location) => ({
      id: location.id,
      lat: location.lat,
      lng: location.lng,
      title: location.name,
      content: '', // 추가 위치는 주소 정보 없음
      category: 'additional', // 추가 마커 구분
    }))

    return [mainMarker, ...additionalMarkers]
  }, [
    media.media_id,
    media.latitude,
    media.longitude,
    media.name,
    media.address,
    media.daily_impressions,
    media.price,
    media.images?.[0]?.image_url,
    additionalLocations
  ])

  // 모든 마커를 포함하는 중심점 및 줄 레벨 계산
  const { center, zoom } = useMemo(() => {
    const validMarkers = allMarkers.filter((m) => m.lat !== 0 && m.lng !== 0)
    
    if (validMarkers.length === 0) {
      return { 
        center: { lat: 37.5665, lng: 126.978 }, // 서울 시청 기본 위치
        zoom: 16 
      }
    }
    
    if (validMarkers.length === 1) {
      // 마커가 하나만 있으면 기존처럼
      return {
        center: { lat: validMarkers[0].lat, lng: validMarkers[0].lng },
        zoom: 16
      }
    }
    
    // 여러 마커가 있으면 중심점 계산
    const avgLat = validMarkers.reduce((sum, m) => sum + m.lat, 0) / validMarkers.length
    const avgLng = validMarkers.reduce((sum, m) => sum + m.lng, 0) / validMarkers.length
    
    return {
      center: { lat: avgLat, lng: avgLng },
      zoom: 13 // 여러 마커를 볼 수 있도록 좀 더 멀리
    }
  }, [allMarkers])

  return (
    <div className={`relative w-full h-full ${className || ''}`}>
      <NaverMap
        markers={allMarkers}
        center={center}
        zoom={zoom}
        showControls  // 자체 컨트롤 사용
        onExpand={handleExpand}
        isExpanded={isExpanded}
        width="100%"
        height="100%"
      />
    </div>
  )
}