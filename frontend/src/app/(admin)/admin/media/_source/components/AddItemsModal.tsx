'use client'

import React, { useState, useMemo, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { X, Search, Plus, MapPin, Clock, CheckCircle } from 'lucide-react'
import { useV1AdminsMediasListQuery } from '@/generated/swagger/AdminsMedia/AdminsMedia.query'

interface PackageItem {
  media_id: number
  name: string
  media_category: string
  location: {
    city: string
    district: string
    town: string
  }
  period_type: string
  period_value: number
  created_at: string
  is_visible: boolean
}

interface MediaSearchItem {
  readonly media_id: number
  name: string
  media_category: 'elevator' | 'elevator_pkg' | 'billboard' | 'bus' | 'bus_pkg'
  location: {
    city: string | null | undefined
    district: string | null | undefined
    town: string | null | undefined
  }
  period_type: '개월' | '주'
  period_value: number
  created_at: string
  is_visible: boolean
}

interface AddItemsModalProps {
  isOpen: boolean
  onClose: () => void
  existingItemIds: number[]
  packageBrand: string
  onAddItems: (newItems: PackageItem[]) => void
}

export function AddItemsModal({ isOpen, onClose, existingItemIds, packageBrand, onAddItems }: AddItemsModalProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set())
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  // 검색어 디바운싱 (직접 구현)
  const debouncedSearch = useCallback((query: string) => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearchQuery(query)
      setCurrentPage(1) // 새 검색 시 첫 페이지로
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [])

  React.useEffect(() => {
    const cleanup = debouncedSearch(searchQuery)
    return cleanup
  }, [searchQuery, debouncedSearch])

  // 어드민 매체 검색 API 호출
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
      enabled: isOpen, // 모달이 열려있을 때만 실행
    }
  })

  // 검색 결과에서 이미 추가된 아이템 구분
  const { availableItems, alreadyAddedItems } = useMemo(() => {
    const items = mediaSearchResponse?.results || []
    const existingIdSet = new Set(existingItemIds)
    
    const available: MediaSearchItem[] = []
    const alreadyAdded: MediaSearchItem[] = []
    
    items.forEach(item => {
      // MediaListType을 MediaSearchItem 타입으로 변환
      const searchItem: MediaSearchItem = {
        ...item,
        location: {
          city: item.location?.city || null,
          district: item.location?.district || null,
          town: item.location?.town || null,
        },
        is_visible: item.is_visible ?? true, // undefined일 경우 true로 기본값 설정
      }
      
      if (existingIdSet.has(item.media_id)) {
        alreadyAdded.push(searchItem)
      } else {
        available.push(searchItem)
      }
    })
    
    return { availableItems: available, alreadyAddedItems: alreadyAdded }
  }, [mediaSearchResponse?.results, existingItemIds])

  const handleSelectItem = (mediaId: number) => {
    const newSelectedItems = new Set(selectedItems)
    if (newSelectedItems.has(mediaId)) {
      newSelectedItems.delete(mediaId)
    } else {
      newSelectedItems.add(mediaId)
    }
    setSelectedItems(newSelectedItems)
  }

  const handleSelectAll = () => {
    if (selectedItems.size === availableItems.length && availableItems.length > 0) {
      setSelectedItems(new Set())
    } else {
      setSelectedItems(new Set(availableItems.map(item => item.media_id)))
    }
  }

  const handleAddItems = () => {
    if (selectedItems.size === 0) return
    
    const itemsToAdd = availableItems
      .filter(item => selectedItems.has(item.media_id))
      .map(item => ({
        media_id: item.media_id,
        name: item.name,
        media_category: item.media_category,
        location: {
          city: item.location.city || '',
          district: item.location.district || '',
          town: item.location.town || '',
        },
        period_type: item.period_type,
        period_value: item.period_value,
        created_at: item.created_at,
        is_visible: item.is_visible
      }))
    
    onAddItems(itemsToAdd)
    setSelectedItems(new Set())
    setSearchQuery('')
    setDebouncedSearchQuery('')
  }

  const handleClose = () => {
    setSelectedItems(new Set())
    setSearchQuery('')
    setDebouncedSearchQuery('')
    setCurrentPage(1)
    onClose()
  }

  const handleLoadMore = () => {
    setCurrentPage(prev => prev + 1)
  }

  if (!isOpen) return null

  const totalPages = Math.ceil((mediaSearchResponse?.count || 0) / 20)
  const hasNextPage = currentPage < totalPages

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={handleClose} />
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[80vh] flex flex-col">
        {/* 헤더 */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">매체 추가</h2>
            <p className="text-sm text-gray-500 mt-1">
              패키지에 추가할 <span className="font-medium text-blue-600">{packageBrand}</span> 브랜드 엘리베이터 매체를 검색하고 선택해주세요
            </p>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* 검색 및 선택 컨트롤 */}
        <div className="p-6 border-b bg-gray-50">
          <div className="space-y-4">
            {/* 검색창 */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder={`${packageBrand} 브랜드 매체명으로 검색... (예: 강남, 롯데)`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    e.stopPropagation()
                  }
                }}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* 검색 결과 정보 */}
            {mediaSearchResponse && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {availableItems.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="text-sm text-purple-600 hover:text-purple-700 font-medium"
                    >
                      {selectedItems.size === availableItems.length ? '전체 해제' : '전체 선택'}
                    </button>
                  )}
                  <span className="text-sm text-gray-600">
                    {selectedItems.size}개 선택됨
                  </span>
                </div>
                <span className="text-sm text-gray-500">
                  전체 {mediaSearchResponse.count}개 중 {availableItems.length}개 추가 가능
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 매체 목록 */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mb-4"></div>
              <p className="text-gray-500">매체를 검색하는 중...</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <div className="text-red-400 mb-2">
                <X className="h-12 w-12 mx-auto" />
              </div>
              <p className="text-red-600">검색 중 오류가 발생했습니다</p>
              <p className="text-gray-500 text-sm mt-1">잠시 후 다시 시도해주세요</p>
            </div>
          ) : !mediaSearchResponse || mediaSearchResponse.count === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-2">
                <Search className="h-12 w-12 mx-auto" />
              </div>
              <p className="text-gray-500">
                {searchQuery.trim() ? '검색 결과가 없습니다' : '매체를 검색해주세요'}
              </p>
              {searchQuery.trim() && (
                <p className="text-gray-400 text-sm mt-1">
                  다른 검색어를 시도해보세요
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* 추가 가능한 매체 */}
              {availableItems.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-3">
                    추가 가능한 매체 ({availableItems.length}개)
                  </h3>
                  <div className="grid gap-3">
                    {availableItems.map((item) => (
                      <label
                        key={item.media_id}
                        className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-green-50 cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedItems.has(item.media_id)}
                          onChange={() => handleSelectItem(item.media_id)}
                          className="h-4 w-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                        />
                        <div className="ml-3 flex-1">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {item.name}
                              </p>
                              <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                                <MapPin className="h-3 w-3" />
                                <span>{item.location.district || ''} {item.location.town || ''}</span>
                                <Clock className="h-3 w-3 ml-2" />
                                <span>{item.period_value}{item.period_type}</span>
                              </div>
                            </div>
                            <div className="text-right text-xs text-gray-400">
                              <p>ID: {item.media_id}</p>
                              {!item.is_visible && (
                                <p className="text-red-500">비활성</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* 이미 추가된 매체 */}
              {alreadyAddedItems.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-sm font-medium text-gray-700 mb-3">
                    이미 패키지에 포함된 매체 ({alreadyAddedItems.length}개)
                  </h3>
                  <div className="grid gap-3">
                    {alreadyAddedItems.map((item) => (
                      <div
                        key={item.media_id}
                        className="flex items-center p-4 border border-gray-200 rounded-lg bg-gray-50"
                      >
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <div className="ml-3 flex-1">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium text-gray-600">
                                {item.name}
                              </p>
                              <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                                <MapPin className="h-3 w-3" />
                                <span>{item.location.district || ''} {item.location.town || ''}</span>
                                <Clock className="h-3 w-3 ml-2" />
                                <span>{item.period_value}{item.period_type}</span>
                              </div>
                            </div>
                            <div className="text-right text-xs text-gray-400">
                              <p>이미 추가됨</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 더 보기 버튼 */}
              {hasNextPage && (
                <div className="text-center pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleLoadMore}
                    disabled={isLoading}
                  >
                    {isLoading ? '로딩 중...' : '더 보기'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 푸터 */}
        <div className="flex items-center justify-between p-6 border-t bg-gray-50">
          <div className="text-sm text-gray-600">
            {selectedItems.size > 0 && (
              <span className="text-green-600 font-medium">
                {selectedItems.size}개 매체를 패키지에 추가합니다
              </span>
            )}
          </div>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
            >
              취소
            </Button>
            <Button
              type="button"
              onClick={handleAddItems}
              disabled={selectedItems.size === 0}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Plus className="mr-2 h-4 w-4" />
              선택된 매체 추가 ({selectedItems.size})
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}