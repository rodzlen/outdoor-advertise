'use client'

import { useMapExpand } from '@/components/map/hooks/use-map-expand'
import { MapControls } from './map-controls'
import { MapProvider, useMapContext } from '@/components/map/context/map-context'
import type { MapContainerProps } from '@/components/map/types'
import { cn } from '@/lib/utils'

/**
 * 내부 컨테이너 컴포넌트 (Context 사용)
 */
function MapContainerInner({
  children,
  className,
  expandable = false,
  showControls = true,
  layout = 'default',
  expandedLayout = 'fullscreen',
  height = '400px',
  isExpanded: controlledExpanded,
  onExpand,
  renderControls,
  renderOverlay,
}: MapContainerProps) {
  const { mapInstance } = useMapContext()

  // 확대/축소 상태 관리
  const { isExpanded, toggleExpand } = useMapExpand({
    defaultExpanded: controlledExpanded,
    onExpand,
  })

  // 실제 확대 상태 (controlled vs uncontrolled)
  const actualExpanded = controlledExpanded !== undefined ? controlledExpanded : isExpanded

  // 레이아웃에 따른 스타일
  const getContainerStyle = () => {
    if (actualExpanded) {
      switch (expandedLayout) {
        case 'modal':
          return 'fixed inset-4 z-[9999] rounded-2xl shadow-2xl'
        case 'fullscreen':
        default:
          return 'fixed inset-0 z-[9999]'
      }
    }

    switch (layout) {
      case 'compact':
        return 'relative w-full rounded-lg overflow-hidden'
      case 'fullscreen':
        return 'absolute inset-0'
      case 'default':
      default:
        return 'relative w-full rounded-xl overflow-hidden'
    }
  }

  // 높이 스타일
  const heightStyle = actualExpanded ? 'h-full' : height

  // 줌 핸들러 - 이제 실제 지도 인스턴스와 연결됨
  const handleZoomIn = () => {
    if (!mapInstance) return
    const currentZoom = mapInstance.getZoom()
    const maxZoom = mapInstance.getOptions('maxZoom') as number || 21
    if (currentZoom < maxZoom) {
      mapInstance.setZoom(currentZoom + 1)
    }
  }

  const handleZoomOut = () => {
    if (!mapInstance) return
    const currentZoom = mapInstance.getZoom()
    const minZoom = mapInstance.getOptions('minZoom') as number || 1
    if (currentZoom > minZoom) {
      mapInstance.setZoom(currentZoom - 1)
    }
  }

  return (
    <>
      {/* 확대 시 배경 오버레이 */}
      {actualExpanded && expandedLayout === 'modal' && (
        <div
          className="fixed inset-0 bg-black/50 z-[9998]"
          onClick={toggleExpand}
        />
      )}

      <div
        className={cn(
          getContainerStyle(),
          'bg-white transition-all duration-300',
          className
        )}
        style={{ height: heightStyle }}
      >
        {/* 지도 영역 */}
        <div className="relative w-full h-full">
          {children}

          {/* 컨트롤 렌더링 */}
          {showControls && (
            renderControls ? (
              renderControls({
                isExpanded: actualExpanded,
                onExpand: toggleExpand,
                onZoomIn: handleZoomIn,
                onZoomOut: handleZoomOut,
              })
            ) : (
              <MapControls
                expandable={expandable}
                isExpanded={actualExpanded}
                onExpand={toggleExpand}
                onZoomIn={handleZoomIn}
                onZoomOut={handleZoomOut}
              />
            )
          )}

          {/* 오버레이 렌더링 */}
          {renderOverlay && renderOverlay({
            isExpanded: actualExpanded,
            markers: [],
            selectedMarker: undefined,
          })}
        </div>
      </div>
    </>
  )
}

/**
 * 지도 컨테이너 컴포넌트
 * 지도와 컨트롤, 오버레이를 포함하는 메인 컨테이너
 *
 * @example
 * ```tsx
 * <MapContainer expandable showControls>
 *   <NaverMap markers={markers} />
 * </MapContainer>
 * ```
 */
export function MapContainer({
  ...props
}: MapContainerProps) {
  return (
    <MapProvider>
      <MapContainerInner {...props} />
    </MapProvider>
  )
}