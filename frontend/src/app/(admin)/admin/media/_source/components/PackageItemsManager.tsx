'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FormSection } from '../../../_components/form-fields'
import { Plus, Minus } from 'lucide-react'
import { RemoveItemsModal } from './RemoveItemsModal'
import { AddItemsModal } from './AddItemsModal'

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

interface PackageItemsManagerProps {
  packageItems: PackageItem[]
  packageBrand: string
  onItemsUpdate: (updatedItems: PackageItem[]) => void
}

export function PackageItemsManager({ packageItems, packageBrand, onItemsUpdate }: PackageItemsManagerProps) {
  const [showRemoveModal, setShowRemoveModal] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)

  const handleRemoveItems = (removedItemIds: number[]) => {
    const updatedItems = packageItems.filter(item => !removedItemIds.includes(item.media_id))
    onItemsUpdate(updatedItems)
    setShowRemoveModal(false)
  }

  const handleAddItems = (newItems: PackageItem[]) => {
    const existingIds = new Set(packageItems.map(item => item.media_id))
    const itemsToAdd = newItems.filter(item => !existingIds.has(item.media_id))
    const updatedItems = [...packageItems, ...itemsToAdd]
    onItemsUpdate(updatedItems)
    setShowAddModal(false)
  }

  return (
    <>
      <Card className="p-6">
        <FormSection
          title="패키지 아이템 관리"
          description={`패키지에 포함된 엘리베이터 매체를 관리할 수 있습니다. (현재 ${packageItems.length}개 포함)`}
        >
          <div className="space-y-4">
            {/* 버튼 그룹 */}
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAddModal(true)}
                className="flex-1 bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
              >
                <Plus className="mr-2 h-4 w-4" />
                매체 추가
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowRemoveModal(true)}
                className="flex-1 bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
                disabled={packageItems.length === 0}
              >
                <Minus className="mr-2 h-4 w-4" />
                매체 제거
              </Button>
            </div>

            {/* 현재 패키지 아이템 요약 */}
            {packageItems.length > 0 ? (
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-medium text-gray-700">
                    현재 패키지 구성
                  </h4>
                  <span className="text-sm text-gray-500">
                    총 {packageItems.length}개 매체
                  </span>
                </div>
                
                {/* 지역별 요약 */}
                <div className="grid gap-2">
                  {(() => {
                    const locationGroups = packageItems.reduce((acc, item) => {
                      const locationKey = `${item.location.district} ${item.location.town}`
                      if (!acc[locationKey]) {
                        acc[locationKey] = []
                      }
                      acc[locationKey].push(item)
                      return acc
                    }, {} as Record<string, PackageItem[]>)

                    return Object.entries(locationGroups).map(([location, items]) => (
                      <div key={location} className="flex justify-between text-sm">
                        <span className="text-gray-600">{location}</span>
                        <span className="text-gray-800 font-medium">{items.length}개 매체</span>
                      </div>
                    ))
                  })()}
                </div>
              </div>
            ) : (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">
                      패키지가 비어있습니다
                    </h3>
                    <p className="mt-1 text-sm text-yellow-700">
                      "매체 추가" 버튼을 클릭하여 엘리베이터 매체를 패키지에 추가해주세요.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 도움말 */}
            <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded border border-blue-200">
              <p><strong>사용 방법:</strong></p>
              <ul className="mt-1 space-y-1 list-disc list-inside text-xs">
                <li><strong>매체 추가:</strong> 어드민 매체 검색을 통해 엘리베이터 매체를 패키지에 추가할 수 있습니다</li>
                <li><strong>매체 제거:</strong> 현재 패키지에 포함된 매체를 검색하여 제거할 수 있습니다</li>
                <li><strong>대용량 처리:</strong> 수천 개의 매체도 효율적으로 검색하고 관리할 수 있습니다</li>
              </ul>
            </div>
          </div>
        </FormSection>
      </Card>

      {/* 모달들 */}
      <RemoveItemsModal
        isOpen={showRemoveModal}
        onClose={() => setShowRemoveModal(false)}
        packageItems={packageItems}
        onRemoveItems={handleRemoveItems}
      />

      <AddItemsModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        existingItemIds={packageItems.map(item => item.media_id)}
        packageBrand={packageBrand}
        onAddItems={handleAddItems}
      />
    </>
  )
}