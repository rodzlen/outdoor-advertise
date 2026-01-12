'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'

interface MediaFiltersProps {
  searchTerm: string
  setSearchTerm: (value: string) => void
  isPackageFilter: 'all' | 'true' | 'false'
  setIsPackageFilter: (value: 'all' | 'true' | 'false') => void
  categoryFilter: 'all' | 'billboard' | 'bus' | 'elevator'
  setCategoryFilter: (value: 'all' | 'billboard' | 'bus' | 'elevator') => void
  orderBy: 'name' | '-name' | 'created_at' | '-created_at'
  setOrderBy: (value: 'name' | '-name' | 'created_at' | '-created_at') => void
  onFilterChange: () => void
}

export function MediaFilters({
  searchTerm,
  setSearchTerm,
  isPackageFilter,
  setIsPackageFilter,
  categoryFilter,
  setCategoryFilter,
  orderBy,
  setOrderBy,
  onFilterChange,
}: MediaFiltersProps) {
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
            placeholder="매체명 검색..."
            value={localSearchTerm}
            onChange={(e) => setLocalSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>
      {/* 패키지 여부 필터 */}
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-gray-700">패키지 여부</label>
        <Select
          value={isPackageFilter}
          onValueChange={(value: 'all' | 'true' | 'false') => {
            setIsPackageFilter(value)
            onFilterChange()
          }}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체</SelectItem>
            <SelectItem value="false">일반 매체</SelectItem>
            <SelectItem value="true">패키지 상품</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* 카테고리 필터 */}
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-gray-700">카테고리</label>
        <Select
          value={categoryFilter}
          onValueChange={(value: 'all' | 'billboard' | 'bus' | 'elevator') => {
            setCategoryFilter(value)
            onFilterChange()
          }}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체</SelectItem>
            <SelectItem value="billboard">전광판</SelectItem>
            <SelectItem value="bus">버스정류장</SelectItem>
            <SelectItem value="elevator">엘리베이터</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* 정렬 */}
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-gray-700">정렬</label>
        <Select
          value={orderBy}
          onValueChange={(value: 'name' | '-name' | 'created_at' | '-created_at') => {
            setOrderBy(value)
            onFilterChange()
          }}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="-created_at">최신순</SelectItem>
            <SelectItem value="created_at">오래된 순</SelectItem>
            <SelectItem value="name">이름순 (ㄱ→ㅎ)</SelectItem>
            <SelectItem value="-name">이름 역순 (ㅎ→ㄱ)</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
