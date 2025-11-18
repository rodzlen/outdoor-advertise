import { X } from 'lucide-react'
import type { MediaCategory } from '@/types/entities'
import { getMediaDetails } from '@/utils/detail-modal-data'

interface DetailModalProps {
  isOpen: boolean
  onClose: () => void
  media?: any
  category?: MediaCategory
  isPackage?: boolean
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
                
                {/* 패키지 매체 리스트 */}
                {section.packageItems && section.packageItems.length > 0 && (
                  <div className="max-h-96 overflow-y-auto border border-gray-200 rounded-lg bg-gray-50">
                    {section.packageItems.map((item, itemIndex) => (
                      <div 
                        key={item.id || itemIndex} 
                        className="p-4 border-b border-gray-200 last:border-b-0 bg-white mx-2 mt-2 last:mb-2 rounded-lg"
                      >
                        <div className="font-medium text-sm text-neutral-800 mb-1">
                          {item.name}
                        </div>
                        {item.address && (
                          <div className="text-xs text-neutral-500">
                            {item.address}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
