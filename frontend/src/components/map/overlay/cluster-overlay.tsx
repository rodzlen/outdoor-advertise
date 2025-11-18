'use client'

import { useState, useEffect } from 'react'
import type { MapMarker } from '@/components/map/types'
import { X, MapPin, Image as ImageIcon } from 'lucide-react'

interface ClusterOverlayProps {
  markers: MapMarker[]
  isOpen: boolean
  onClose: () => void
  position: { x: number; y: number }
  onMarkerClick?: (marker: MapMarker) => void
  onFitBounds?: (markers: MapMarker[]) => void
}

export function ClusterOverlay({
  markers,
  isOpen,
  onClose,
  position,
  onMarkerClick,
  onFitBounds
}: ClusterOverlayProps) {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true)
    } else {
      // 애니메이션 후 숨김
      const timer = setTimeout(() => setIsVisible(false), 200)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  if (!isVisible) return null

  const handleMarkerClick = (marker: MapMarker) => {
    if (onMarkerClick) {
      onMarkerClick(marker)
    }
    onClose()
  }

  const handleShowAll = () => {
    if (onFitBounds) {
      onFitBounds(markers)
    }
    onClose()
  }

  return (
    <>      
      {/* 클러스터 오버레이 */}
      <div
        className={`absolute z-50 bg-white rounded-2xl shadow-xl border border-gray-200 transition-all duration-200 ${
          isOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
          transform: 'translate(-50%, -100%)',
          width: '320px',
          maxHeight: '480px'
        }}
      >
        {/* 헤더 */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <MapPin className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">
                매체 {markers.length}개
              </h3>
              <p className="text-sm text-gray-500">
                이 지역의 매체 목록
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* 전체 보기 버튼 */}
        <div className="p-3 border-b border-gray-100">
          <button
            onClick={handleShowAll}
            className="w-full py-2 px-3 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
          >
            모든 매체 지도에서 보기
          </button>
        </div>

        {/* 매체 리스트 */}
        <div className="max-h-80 overflow-y-auto">
          {markers.map((marker, index) => (
            <div
              key={marker.id || index}
              className="p-3 border-b border-gray-50 last:border-b-0 hover:bg-gray-50 cursor-pointer transition-colors"
              onClick={() => handleMarkerClick(marker)}
            >
              <div className="flex gap-3">
                {/* 이미지 */}
                {marker.imageUrl ? (
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                    <img
                      src={marker.imageUrl}
                      alt={marker.title || '매체 이미지'}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                        e.currentTarget.parentElement!.innerHTML = `
                          <div class="w-full h-full bg-gray-200 flex items-center justify-center">
                            <svg class="w-6 h-6 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fill-rule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clip-rule="evenodd" />
                            </svg>
                          </div>
                        `
                      }}
                    />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-lg bg-gray-200 flex items-center justify-center flex-shrink-0">
                    <ImageIcon className="w-6 h-6 text-gray-400" />
                  </div>
                )}

                {/* 정보 */}
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-gray-900 text-sm line-clamp-2 mb-1">
                    {marker.title || '매체명 없음'}
                  </h4>
                  
                  {marker.exposureInfo && (
                    <p className="text-xs text-gray-500 line-clamp-1 mb-1">
                      {marker.exposureInfo}
                    </p>
                  )}
                  
                  {marker.price && (
                    <p className="text-xs font-medium text-blue-600">
                      {marker.price}
                    </p>
                  )}

                  {/* 주소 정보 */}
                  {marker.address && (
                    <p className="text-xs text-gray-400 mt-1">
                      {marker.address}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 말풍선 꼬리 */}
        <div
          className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0"
          style={{
            borderLeft: '12px solid transparent',
            borderRight: '12px solid transparent',
            borderTop: '12px solid white',
            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))'
          }}
        />
      </div>
    </>
  )
}