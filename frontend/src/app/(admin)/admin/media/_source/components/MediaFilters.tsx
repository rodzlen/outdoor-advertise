'use client'

import React from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface MediaFiltersProps {
  isPackageFilter: 'all' | 'true' | 'false'
  setIsPackageFilter: (value: 'all' | 'true' | 'false') => void
  categoryFilter: 'all' | 'billboard' | 'bus' | 'elevator'
  setCategoryFilter: (value: 'all' | 'billboard' | 'bus' | 'elevator') => void
  orderBy: 'name' | '-name' | 'created_at' | '-created_at'
  setOrderBy: (value: 'name' | '-name' | 'created_at' | '-created_at') => void
  onFilterChange: () => void
}

export function MediaFilters({
  isPackageFilter,
  setIsPackageFilter,
  categoryFilter,
  setCategoryFilter,
  orderBy,
  setOrderBy,
  onFilterChange,
}: MediaFiltersProps) {
  return (
    <div className="flex items-center gap-4 rounded-lg border bg-white p-4">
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
            <SelectItem value="bus">버스</SelectItem>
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