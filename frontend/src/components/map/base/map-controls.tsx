'use client'

import type { MapControlsProps } from '@/components/map/types'
import { cn } from '@/lib/utils'

/**
 * 지도 컨트롤 컴포넌트
 * 줌 인/아웃, 전체화면 등의 컨트롤 버튼 제공
 *
 * @example
 * ```tsx
 * <MapControls
 *   expandable
 *   zoomable
 *   onExpand={handleExpand}
 *   onZoomIn={handleZoomIn}
 *   onZoomOut={handleZoomOut}
 * />
 * ```
 */
export function MapControls({
  expandable = true,
  zoomable = true,
  isExpanded = false,
  onExpand,
  onZoomIn,
  onZoomOut,
  position = 'top-right',
  className,
}: MapControlsProps) {
  // 포지션에 따른 위치 스타일
  const getPositionStyle = () => {
    switch (position) {
      case 'top-left':
        return 'top-4 left-4'
      case 'bottom-left':
        return 'bottom-4 left-4'
      case 'bottom-right':
        return 'bottom-4 right-4'
      case 'top-right':
      default:
        return 'top-4 right-4'
    }
  }

  return (
    <div className={cn('absolute flex flex-col gap-2 z-10', getPositionStyle(), className)}>
      {/* 전체화면 버튼 */}
      {expandable && onExpand && (
        <button
          onClick={onExpand}
          className="w-10 h-10 bg-white rounded-full shadow-md flex items-center justify-center hover:bg-gray-50 transition-colors"
          aria-label={isExpanded ? '전체화면 종료' : '전체화면'}
        >
          {isExpanded ? (
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M5 5L15 15M5 15L15 5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12.5 2.5H17.5V7.5M2.5 12.5V17.5H7.5M17.5 2.5L11.6667 8.33333M8.33333 11.6667L2.5 17.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>
      )}

      {/* 줌 컨트롤 */}
      {zoomable && (onZoomIn || onZoomOut) && (
        <div className="flex flex-col bg-white rounded-full shadow-md overflow-hidden">
          {onZoomIn && (
            <button
              onClick={onZoomIn}
              className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 transition-colors border-b border-neutral-200"
              aria-label="확대"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M10 4V16M4 10H16"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
          {onZoomOut && (
            <button
              onClick={onZoomOut}
              className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 transition-colors"
              aria-label="축소"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M4 10H16"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  )
}