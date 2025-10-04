'use client'

import { MapContainer } from '../base/map-container'
import { NaverMap } from '../core/naver-map'
import { useMapExpand } from '@/components/map/hooks/use-map-expand'
import type { MapMarker, MapCenter } from '@/components/map/types'

interface ExpandableMapProps {
  markers?: MapMarker[]
  center?: MapCenter
  zoom?: number
  height?: string
  className?: string
  onMarkerClick?: (marker: MapMarker) => void
  expandedLayout?: 'fullscreen' | 'modal'
}

/**
 * 확대/축소 가능한 지도 컴포넌트
 * 전체화면 모드를 지원하는 지도
 *
 * @example
 * ```tsx
 * <ExpandableMap
 *   markers={markers}
 *   onMarkerClick={handleMarkerClick}
 * />
 * ```
 */
export function ExpandableMap({
  markers = [],
  center,
  zoom,
  height = '400px',
  className,
  onMarkerClick,
  expandedLayout = 'fullscreen',
}: ExpandableMapProps) {
  const { isExpanded, toggleExpand } = useMapExpand()

  return (
    <MapContainer
      expandable
      showControls  // MapContainer의 통합 컨트롤 사용
      height={height}
      isExpanded={isExpanded}
      onExpand={toggleExpand}
      expandedLayout={expandedLayout}
      className={className}
    >
      <NaverMap
        markers={markers}
        center={center}
        zoom={zoom}
        onMarkerClick={onMarkerClick}
        showControls={false}  // NaverMap 자체 컨트롤 비활성화 (MapContainer에서 처리)
        width="100%"
        height="100%"
      />
    </MapContainer>
  )
}