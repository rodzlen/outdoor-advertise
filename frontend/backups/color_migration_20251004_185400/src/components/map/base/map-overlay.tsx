'use client'

import type { MapOverlayProps } from '@/components/map/types'
import { cn } from '@/lib/utils'

/**
 * 지도 오버레이 컴포넌트
 * 지도 위에 표시되는 추가 UI 요소를 위한 컨테이너
 *
 * @example
 * ```tsx
 * <MapOverlay position="top">
 *   <FilterPanel />
 * </MapOverlay>
 * ```
 */
export function MapOverlay({
  children,
  className,
  position = 'top',
}: MapOverlayProps) {
  // 포지션에 따른 위치 스타일
  const getPositionStyle = () => {
    switch (position) {
      case 'top':
        return 'top-0 left-0 right-0 pt-4 px-4'
      case 'bottom':
        return 'bottom-0 left-0 right-0 pb-4 px-4'
      case 'left':
        return 'left-0 top-0 bottom-0 pl-4 py-4'
      case 'right':
        return 'right-0 top-0 bottom-0 pr-4 py-4'
      case 'center':
        return 'inset-0 flex items-center justify-center p-4'
      default:
        return 'top-0 left-0 right-0 pt-4 px-4'
    }
  }

  if (!children) return null

  return (
    <div
      className={cn(
        'absolute z-20 pointer-events-none',
        getPositionStyle(),
        className
      )}
    >
      <div className="pointer-events-auto">
        {children}
      </div>
    </div>
  )
}