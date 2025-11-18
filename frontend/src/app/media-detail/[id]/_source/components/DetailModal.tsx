import { X } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import type { MediaCategory } from '@/types/entities'
import { getMediaDetails } from '@/utils/detail-modal-data'

interface DetailModalProps {
  isOpen: boolean
  onClose: () => void
  media?: any
  category?: MediaCategory
  isPackage?: boolean
}

// 가상화 스크롤 컴포넌트 - 원본 데이터 직접 처리
function VirtualizedList({ 
  rawData, 
  category 
}: { 
  rawData: any[]
  category: MediaCategory 
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [containerHeight, setContainerHeight] = useState(384) // max-h-96 = 384px
  
  // 필요할 때만 변환하는 함수 (10개 정도만)
  const transformItem = (item: any): { id: string; name: string; address?: string } => {
    if (category === 'apartment') {
      return {
        id: String(item.media_id || Math.random()),
        name: item.name || '건물명 없음',
        address: item.coordinates?.[0]?.address || '주소 정보 없음'
      }
    }
    
    if (category === 'busStop') {
      return {
        id: String(item.bus_stop_code || Math.random()),
        name: item.bus_stop_name || '정류장명 없음',
        address: `정류장 코드: ${item.bus_stop_code || '정보 없음'}`
      }
    }
    
    // 기본값
    return {
      id: String(Math.random()),
      name: '정보 없음',
      address: '주소 정보 없음'
    }
  }

  const itemHeight = 80 // 각 아이템 높이 (p-4 + borders)
  const visibleCount = Math.ceil(containerHeight / itemHeight) + 2 // 버퍼 추가
  const startIndex = Math.floor(scrollTop / itemHeight)
  const endIndex = Math.min(startIndex + visibleCount, rawData.length)
  
  // 보이는 부분만 변환! (10개 정도만)
  const visibleRawData = rawData.slice(startIndex, endIndex)
  const visibleItems = visibleRawData.map(transformItem)
  
  // 디버깅 정보 출력
  console.log('🔄 가상화 정보:', {
    전체아이템수: rawData.length,
    렌더링된아이템수: visibleItems.length,
    시작인덱스: startIndex,
    종료인덱스: endIndex,
    스크롤위치: scrollTop,
    컨테이너높이: containerHeight
  })
  
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    
    const resizeObserver = new ResizeObserver(entries => {
      const entry = entries[0]
      setContainerHeight(entry.contentRect.height)
    })
    
    resizeObserver.observe(container)
    return () => resizeObserver.disconnect()
  }, [])
  
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop)
  }
  
  return (
    <div className="space-y-2">
      {/* 가상화 상태 표시 */}
      <div className="text-xs text-blue-600 bg-blue-50 p-2 rounded border">
        🚀 실시간 변환: {visibleItems.length}개/{rawData.length}개 처리 중
        {rawData.length > 100 && ' (초고속 최적화 활성화)'}
      </div>
      
      <div 
        ref={containerRef}
        className="max-h-96 overflow-y-auto border border-gray-200 rounded-lg bg-gray-50"
        onScroll={handleScroll}
      >
      {/* 전체 높이 유지를 위한 spacer */}
      <div style={{ height: rawData.length * itemHeight, position: 'relative' }}>
        {/* 실제 렌더링되는 아이템들 */}
        {visibleItems.map((item, index) => {
          const actualIndex = startIndex + index
          const isLast = actualIndex === rawData.length - 1
          
          return (
            <div
              key={item.id || actualIndex}
              className="absolute p-4 border-b border-gray-200 bg-white rounded-lg"
              style={{
                top: actualIndex * itemHeight + 8, // mt-2
                left: 8, // mx-2
                right: 8, // mx-2
                width: 'calc(100% - 16px)', // mx-2 양쪽 여백
                height: itemHeight - 8, // 여백 제외
                borderBottom: isLast ? 'none' : undefined, // 마지막 아이템은 border 제거
                marginBottom: isLast ? 8 : 0, // 마지막 아이템에 mb-2
              }}
            >
              <div className="font-medium text-sm text-neutral-800 mb-1 truncate">
                {item.name}
              </div>
              {item.address && (
                <div className="text-xs text-neutral-500 truncate">
                  {item.address}
                </div>
              )}
            </div>
          )
        })}
      </div>
      </div>
    </div>
  )
}

export function DetailModal({ isOpen, onClose, media, category, isPackage = false }: DetailModalProps) {
  if (!isOpen) return null

  // 매체 데이터가 없거나 카테고리가 없으면 기본 메시지 표시
  if (!media || !category) {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4">
        <div className="max-h-[80vh] w-full max-w-[760px] overflow-hidden rounded-xl bg-white sm:rounded-[24px]">
          <div className="relative flex h-16 items-center justify-center border-b border-gray-200 bg-white">
            <h2 className="text-xl text-neutral-800">광고 상세 정보</h2>
            <button onClick={onClose} className="absolute top-5 right-6" aria-label="닫기">
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="max-h-[calc(80vh-64px)] overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="flex items-center justify-center py-12 text-center">
              <p className="text-neutral-500">상세 정보를 불러올 수 없습니다.</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 매체별 상세 정보 가져오기
  const details = getMediaDetails(media, category, isPackage)

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-[80vh] w-full max-w-[760px] overflow-hidden rounded-xl bg-white sm:rounded-[24px]">
        <div className="relative flex h-16 items-center justify-center border-b border-gray-200 bg-white">
          <h2 className="text-xl text-neutral-800">광고 상세 정보</h2>
          <button onClick={onClose} className="absolute top-5 right-6" aria-label="닫기">
            <X className="h-6 w-6" />
          </button>
        </div>
        <div className="max-h-[calc(80vh-64px)] overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="space-y-6">
            {details.sections.map((section, sectionIndex) => (
              <div key={sectionIndex}>
                <h3 className="mb-3 text-lg font-semibold text-neutral-700">
                  {section.title}
                </h3>
                {/* 일반 매체 사양 정보 */}
                {section.items && (
                  <div className="space-y-2">
                    {section.items.map((item, itemIndex) => (
                      <div key={itemIndex} className="text-sm leading-relaxed text-neutral-500">
                        <span className="font-medium text-neutral-700">{item.label}:</span>{' '}
                        {item.value}
                      </div>
                    ))}
                  </div>
                )}
                
                {/* 패키지 매체 리스트 - 실시간 변환 가상화 */}
                {section.rawData && section.rawData.length > 0 && (
                  <VirtualizedList rawData={section.rawData} category={category!} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
