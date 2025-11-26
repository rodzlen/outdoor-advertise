'use client'

import React, { useState, useMemo, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { X, Search, Plus, MapPin, Clock, CheckCircle } from 'lucide-react'
import { useV1AdminsMediasListQuery } from '@/generated/swagger/AdminsMedia/AdminsMedia.query'
import type { MediaListType } from '@/generated/swagger/@types/data-contracts'

interface ElevatorItem {
  id: number
  name: string
  brand: string
  location: {
    city: string | null
    district: string | null
    town: string | null
  }
}

interface ElevatorItemSelectorProps {
  isOpen: boolean
  onClose: () => void
  packageBrand: string
  existingItemIds: number[]
  onSelectItems: (items: ElevatorItem[]) => void
}

export function ElevatorItemSelector({ 
  isOpen, 
  onClose, 
  packageBrand, 
  existingItemIds, 
  onSelectItems 
}: ElevatorItemSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set())
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  // 검색어 디바운싱
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery)
      setCurrentPage(1)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  // 매체 검색 API 호출 - 동일 브랜드의 엘리베이터만 조회
  const { data: mediaSearchResponse, isLoading, error } = useV1AdminsMediasListQuery({
    variables: {
      query: {
        media_category: 'elevator', // 엘리베이터 매체만 검색
        is_package: false, // 개별 매체만 (패키지 제외)
        brand: packageBrand, // 같은 브랜드만 검색
        name: debouncedSearchQuery.trim() || undefined,
        page: currentPage,
        size: 20,
        order_by: '-created_at'
      }
    },
    options: {
      enabled: isOpen && !!packageBrand, // 모달이 열려있고 브랜드가 있을 때만 실행
    }
  })

  const mediaItems = mediaSearchResponse?.results || []
  const totalCount = mediaSearchResponse?.count || 0
  const totalPages = Math.ceil(totalCount / 20)

  // 사용 가능한 매체 아이템 (기존에 추가된 것들은 제외)
  const availableItems = useMemo(() => {
    return mediaItems.filter((item: MediaListType) => 
      !existingItemIds.includes(item.media_id)
    )
  }, [mediaItems, existingItemIds])

  const handleSelectItem = useCallback((mediaId: number) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev)
      if (newSet.has(mediaId)) {
        newSet.delete(mediaId)
      } else {
        newSet.add(mediaId)
      }
      return newSet
    })
  }, [])

  const handleConfirmSelection = () => {
    const selectedMediaItems = availableItems
      .filter((item: MediaListType) => selectedItems.has(item.media_id))
      .map((item: MediaListType): ElevatorItem => ({
        id: item.media_id,
        name: item.name,
        brand: packageBrand, // 이미 브랜드로 필터링된 결과이므로
        location: {
          city: item.location.city || null,
          district: item.location.district || null,
          town: item.location.town || null,
        }
      }))

    onSelectItems(selectedMediaItems)
    setSelectedItems(new Set())
    setSearchQuery('')
  }

  const handleClose = () => {
    setSelectedItems(new Set())
    setSearchQuery('')
    setCurrentPage(1)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* 모달 헤더 */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">엘리베이터 매체 선택</h2>
            <p className="text-sm text-gray-500 mt-1">
              패키지에 추가할 <span className="font-medium text-blue-600">{packageBrand}</span> 브랜드 엘리베이터 매체를 검색하고 선택해주세요
            </p>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 검색 영역 */}
        <div className="p-6 border-b bg-gray-50">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="매체명으로 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        {/* 컨텐츠 영역 */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-gray-500">검색 중...</div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-red-500">검색 중 오류가 발생했습니다.</div>
            </div>
          ) : availableItems.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-gray-500 text-center">
                <p>검색 결과가 없습니다.</p>
                <p className="text-sm mt-1">
                  {packageBrand} 브랜드의 엘리베이터 매체가 없거나 이미 모두 추가되었습니다.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* 검색 결과 헤더 */}
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-gray-600">
                  총 {totalCount}개 중 {availableItems.length}개 표시
                  {selectedItems.size > 0 && (
                    <span className="ml-2 text-blue-600 font-medium">
                      ({selectedItems.size}개 선택됨)
                    </span>
                  )}
                </p>
              </div>

              {/* 매체 목록 */}
              <div className="space-y-3">
                {availableItems.map((item: MediaListType) => {
                  const isSelected = selectedItems.has(item.media_id)
                  
                  return (
                    <div
                      key={item.media_id}
                      className={`border rounded-lg p-4 cursor-pointer transition-all ${
                        isSelected 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                      onClick={() => handleSelectItem(item.media_id)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-medium text-gray-900">{item.name}</h3>
                            {isSelected && (
                              <CheckCircle className="w-4 h-4 text-blue-500" />
                            )}
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              <span>
                                {[item.location.city, item.location.district, item.location.town]
                                  .filter(Boolean)
                                  .join(' ') || '위치 정보 없음'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>최소 {item.period_value}{item.period_type}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* 페이지네이션 */}
              {totalPages > 1 && (
                <div className="flex justify-center mt-6 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  >
                    이전
                  </Button>
                  <span className="flex items-center px-3 text-sm text-gray-600">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  >
                    다음
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        {/* 모달 푸터 */}
        <div className="flex items-center justify-between p-6 border-t bg-gray-50">
          <p className="text-sm text-gray-600">
            {selectedItems.size}개 매체가 선택되었습니다
          </p>
          <div className="flex gap-3">
            <Button variant="outline" onClick={handleClose}>
              취소
            </Button>
            <Button 
              onClick={handleConfirmSelection}
              disabled={selectedItems.size === 0}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {selectedItems.size}개 매체 추가
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}