'use client'

import React, { useState, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { X, Search, Trash2 } from 'lucide-react'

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

interface RemoveItemsModalProps {
  isOpen: boolean
  onClose: () => void
  packageItems: PackageItem[]
  onRemoveItems: (removedItemIds: number[]) => void
}

export function RemoveItemsModal({ isOpen, onClose, packageItems, onRemoveItems }: RemoveItemsModalProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set())

  // 검색 필터링 (프론트엔드에서 처리)
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return packageItems

    const query = searchQuery.toLowerCase()
    return packageItems.filter(item => 
      item.name.toLowerCase().includes(query) ||
      item.location.district.toLowerCase().includes(query) ||
      item.location.town.toLowerCase().includes(query) ||
      `${item.location.district} ${item.location.town}`.toLowerCase().includes(query)
    )
  }, [packageItems, searchQuery])

  const handleSelectAll = () => {
    if (selectedItems.size === filteredItems.length) {
      setSelectedItems(new Set())
    } else {
      setSelectedItems(new Set(filteredItems.map(item => item.media_id)))
    }
  }

  const handleSelectItem = (mediaId: number) => {
    const newSelectedItems = new Set(selectedItems)
    if (newSelectedItems.has(mediaId)) {
      newSelectedItems.delete(mediaId)
    } else {
      newSelectedItems.add(mediaId)
    }
    setSelectedItems(newSelectedItems)
  }

  const handleRemove = () => {
    if (selectedItems.size === 0) return
    onRemoveItems(Array.from(selectedItems))
    setSelectedItems(new Set())
    setSearchQuery('')
  }

  const handleClose = () => {
    setSelectedItems(new Set())
    setSearchQuery('')
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={handleClose} />
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[80vh] flex flex-col">
        {/* 헤더 */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">매체 제거</h2>
            <p className="text-sm text-gray-500 mt-1">
              패키지에서 제거할 매체를 선택해주세요 (총 {packageItems.length}개)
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
                placeholder="매체명, 지역으로 검색..."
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

            {/* 선택 정보 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="text-sm text-purple-600 hover:text-purple-700 font-medium"
                >
                  {selectedItems.size === filteredItems.length && filteredItems.length > 0 ? '전체 해제' : '전체 선택'}
                </button>
                <span className="text-sm text-gray-600">
                  {selectedItems.size}개 선택됨
                </span>
              </div>
              <span className="text-sm text-gray-500">
                검색 결과: {filteredItems.length}개
              </span>
            </div>
          </div>
        </div>

        {/* 매체 목록 */}
        <div className="flex-1 overflow-y-auto p-6">
          {filteredItems.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-2">
                <Search className="h-12 w-12 mx-auto" />
              </div>
              <p className="text-gray-500">
                {searchQuery.trim() ? '검색 결과가 없습니다' : '패키지에 포함된 매체가 없습니다'}
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {filteredItems.map((item) => (
                <label
                  key={item.media_id}
                  className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedItems.has(item.media_id)}
                    onChange={() => handleSelectItem(item.media_id)}
                    className="h-4 w-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                  />
                  <div className="ml-3 flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {item.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          {item.location.district} {item.location.town}
                        </p>
                      </div>
                      <div className="text-right text-xs text-gray-400">
                        <p>ID: {item.media_id}</p>
                        <p>{item.period_value}{item.period_type}</p>
                      </div>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* 푸터 */}
        <div className="flex items-center justify-between p-6 border-t bg-gray-50">
          <div className="text-sm text-gray-600">
            {selectedItems.size > 0 && (
              <span className="text-red-600 font-medium">
                {selectedItems.size}개 매체가 패키지에서 제거됩니다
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
              onClick={handleRemove}
              disabled={selectedItems.size === 0}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              선택된 매체 제거 ({selectedItems.size})
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}