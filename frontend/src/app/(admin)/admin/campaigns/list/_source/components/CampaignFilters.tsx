'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Search } from 'lucide-react'
import type { V1AdminsCampaignsRetrieveParamsOrderEnumType } from '@/generated/swagger/@types/data-contracts'

interface CampaignFiltersProps {
  searchTerm: string
  setSearchTerm: (value: string) => void
  order: V1AdminsCampaignsRetrieveParamsOrderEnumType
  setOrder: (value: V1AdminsCampaignsRetrieveParamsOrderEnumType) => void
  onFilterChange: () => void
}

export function CampaignFilters({
  searchTerm,
  setSearchTerm,
  order,
  setOrder,
  onFilterChange,
}: CampaignFiltersProps) {
  const [localSearchTerm, setLocalSearchTerm] = useState(searchTerm)
  const timeoutRef = useRef<number | undefined>(undefined)

  // 디바운스 처리
  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    timeoutRef.current = window.setTimeout(() => {
      if (localSearchTerm !== searchTerm) {
        setSearchTerm(localSearchTerm)
        onFilterChange()
      }
    }, 300)

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [localSearchTerm])

  return (
    <div className="flex items-center gap-4 rounded-lg border bg-white p-4">
      {/* 검색 */}
      <div className="flex max-w-sm flex-1 items-center gap-2">
        <label className="text-sm font-medium text-gray-700">검색</label>
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
          <Input
            placeholder="캠페인명 및 회사명으로 검색"
            value={localSearchTerm}
            onChange={(e) => setLocalSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* 정렬 */}
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-gray-700">정렬</label>
        <Select
          value={order}
          onValueChange={(value: V1AdminsCampaignsRetrieveParamsOrderEnumType) => {
            setOrder(value)
            onFilterChange()
          }}
        >
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="desc">최신순</SelectItem>
            <SelectItem value="asc">오래된순</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
