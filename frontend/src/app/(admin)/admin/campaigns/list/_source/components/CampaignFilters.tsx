'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'

interface CampaignFiltersProps {
  searchTerm: string
  setSearchTerm: (value: string) => void
  onFilterChange: () => void
}

export function CampaignFilters({
  searchTerm,
  setSearchTerm,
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
      <div className="flex items-center gap-2 flex-1 max-w-sm">
        <label className="text-sm font-medium text-gray-700">검색</label>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="캠페인명 검색..."
            value={localSearchTerm}
            onChange={(e) => setLocalSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>
    </div>
  )
}