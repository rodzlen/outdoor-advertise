'use client'

import { useMemo, useState, useEffect } from 'react'
import { NaverMap } from '@/components/map/core/naver-map'
import { useMapMarkers } from '@/components/map/hooks/use-map-markers'
import { calculateUnitPrice } from '@/lib/utils/price'
import type { MapMarker } from '@/components/map/types'

interface Media {
  media_id: number
  name: string
  latitude: number
  longitude: number
  media_types: Array<{ name: string }>
  price?: number
  images?: Array<{ image_url: string }>
  isPackage?: boolean
  period_type?: string
  period_value?: number
  min_option?: {
    transmission_second: number
    transmission_per_day: number
    price: number
  }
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
  const [mapInstance, setMapInstance] = useState<naver.maps.Map | null>(null)

  const handleExpand = () => {
    if (onExpandChange) {
      onExpandChange(!isExpanded)
    } else {
      setInternalExpanded(!internalExpanded)
    }
  }
  // 미디어 데이터를 마커로 변환
  const transformMediaToMarker = useMemo(() => {
    return (item: Media): MapMarker => {
      // 매체 카테고리에 따른 detailUrl 생성
      const getDetailUrl = (media: Media) => {
        const mediaType = media.media_types?.[0]?.name
        const params = new URLSearchParams()
        
        // 매체 타입에 따른 type 파라미터 설정
        switch (mediaType) {
          case 'billboard':
            params.set('type', 'billboard')
            break
          case 'busStop':
            params.set('type', 'busStop')
            params.set('productType', media.isPackage ? 'package' : 'single')
            break
          case 'apartment':
            params.set('type', 'apartment')
            params.set('productType', media.isPackage ? 'package' : 'single')
            break
          default:
            params.set('type', 'billboard')
        }
        
        return `/media-detail/${media.media_id}?${params.toString()}`
      }

      const marker = {
        id: String(item.media_id),
        lat: item.latitude,
        lng: item.longitude,
        title: item.name,
        category: item.media_types?.[0]?.name,
        exposureInfo: item.min_option ? 
          `${item.min_option.transmission_second}초 (1일 ${item.min_option.transmission_per_day}회)` : undefined,
        price: item.min_option ? 
          (() => {
            const unitPrice = calculateUnitPrice(item.min_option.price, item.period_value ?? 1)
            console.log('[MediaListMap] min_option 가격 계산:', {
              originalPrice: item.min_option.price,
              periodValue: item.period_value,
              unitPrice,
              periodType: item.period_type
            })
            return `${unitPrice.toLocaleString()}원/${item.period_type === '주' ? '주' : '월'}`
          })() : 
          item.price ? (() => {
            const unitPrice = calculateUnitPrice(item.price, item.period_value ?? 1)
            console.log('[MediaListMap] item.price 가격 계산:', {
              originalPrice: item.price,
              periodValue: item.period_value,
              unitPrice,
              periodType: item.period_type
            })
            return `${unitPrice.toLocaleString()}원/${item.period_type === '주' ? '주' : '월'}`
          })() : undefined,
        imageUrl: item.images?.[0]?.image_url,
        detailUrl: getDetailUrl(item),
        metadata: {
          mediaTypes: item.media_types,
          mediaId: item.media_id,
          isPackage: item.isPackage,
        },
      }
      
      // 디버그 로그 추가
      console.log('마커 데이터 변환:', {
        name: item.name,
        min_option: item.min_option,
        exposureInfo: marker.exposureInfo,
        price: marker.price
      })
      
      return marker
    }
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

  // 마커에 맞춰 지도 영역 자동 조정
  useEffect(() => {
    if (mapInstance && markers.length > 0) {
      const validMarkers = markers.filter((m) => m.lat !== 0 && m.lng !== 0)
      
      if (validMarkers.length > 0) {
        // 모든 마커를 포함하는 영역 계산
        const bounds = new (window as any).naver.maps.LatLngBounds()
        
        validMarkers.forEach((marker) => {
          bounds.extend(new (window as any).naver.maps.LatLng(marker.lat, marker.lng))
        })
        
        // 지도를 해당 영역에 맞춤 (즉시 실행)
        mapInstance.fitBounds(bounds, {
          top: 80,
          right: 80,
          bottom: 80,
          left: 80
        })
        
        console.log('[MediaListMap] fitBounds 적용 - 마커 수:', validMarkers.length)
      }
    }
  }, [markers, mapInstance])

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
        onMapReady={setMapInstance}
      />
    </div>
  )
}
