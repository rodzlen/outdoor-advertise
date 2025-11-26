'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { Search, RefreshCw } from 'lucide-react'
import type { UserOrderBy } from '../types/user'

interface UserFiltersProps {
  searchKeyword: string
  onSearchChange: (keyword: string) => void
  orderBy: UserOrderBy
  onOrderChange: (orderBy: UserOrderBy) => void
  onRefresh: () => void
}

export function UserFilters({
  searchKeyword,
  onSearchChange,
  orderBy,
  onOrderChange,
  onRefresh,
}: UserFiltersProps) {
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // 검색은 실시간으로 처리되므로 별도 처리 불필요
  }

  return (
    <div className="space-y-4">
      {/* 검색 및 정렬 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* 검색 */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="이름 또는 이메일로 검색..."
              value={searchKeyword}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none"
            />
          </div>
        </form>

        {/* 정렬 및 새로고침 */}
        <div className="flex items-center gap-3">
          {/* 정렬 선택 */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">정렬:</label>
            <select
              value={orderBy}
              onChange={(e) => onOrderChange(e.target.value as UserOrderBy)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none"
            >
              <option value="-created_at">최신 가입순</option>
              <option value="created_at">오래된 가입순</option>
            </select>
          </div>

          {/* 새로고침 버튼 */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            새로고침
          </Button>
        </div>
      </div>

      {/* 필터 요약 */}
      {searchKeyword && (
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>검색 결과:</span>
          <span className="font-medium">"{searchKeyword}"</span>
          <button
            onClick={() => onSearchChange('')}
            className="text-purple-600 hover:text-purple-700"
          >
            검색 초기화
          </button>
        </div>
      )}
    </div>
  )
}