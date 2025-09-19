'use client'

import { useState } from 'react'
import type { MediaCategory, MediaFilter } from '../../types'

export interface MediaFiltersProps {
  filter?: MediaFilter
  onFilterChange?: (filter: MediaFilter) => void
  categories?: Array<{ value: MediaCategory | 'all'; label: string }>
  showSearch?: boolean
  showPriceRange?: boolean
  showCategories?: boolean
  className?: string
}

const defaultCategories: Array<{ value: MediaCategory | 'all'; label: string }> = [
  { value: 'all', label: '전체' },
  { value: 'billboard', label: '전광판 광고' },
  { value: 'subway', label: '지하철 광고' },
  { value: 'busStop', label: '버스정류장 광고' },
  { value: 'apartment', label: '아파트 엘리베이터 광고' },
]

export function MediaFilters({
  filter = {},
  onFilterChange,
  categories = defaultCategories,
  showSearch = true,
  showPriceRange = false,
  showCategories = true,
  className = '',
}: MediaFiltersProps) {
  const [searchTerm, setSearchTerm] = useState(filter.searchTerm || '')
  const [selectedCategory, setSelectedCategory] = useState<MediaCategory | 'all'>(
    filter.category || 'all'
  )

  const handleCategoryChange = (category: MediaCategory | 'all') => {
    setSelectedCategory(category)
    onFilterChange?.({
      ...filter,
      category: category === 'all' ? undefined : category,
    })
  }

  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    // Debounce search
    const timeoutId = setTimeout(() => {
      onFilterChange?.({
        ...filter,
        searchTerm: value || undefined,
      })
    }, 300)

    return () => clearTimeout(timeoutId)
  }

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {/* 카테고리 탭 */}
      {showCategories && (
        <div className="flex items-center gap-2 flex-wrap">
          {categories.map((category) => (
            <button
              key={category.value}
              onClick={() => handleCategoryChange(category.value)}
              className={`px-4 py-2.5 h-10 rounded-[100px] border transition-all duration-200 text-[14px] tracking-[-0.35px] ${
                selectedCategory === category.value
                  ? 'border-[#111111] border-[1.5px] bg-white text-[#111111] font-normal'
                  : 'border-[#E5E5EC] bg-white text-[#555555] hover:border-gray-400'
              }`}
            >
              {category.label}
            </button>
          ))}
        </div>
      )}

      {/* 검색바 */}
      {showSearch && (
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="미디어명 또는 위치로 검색"
            className="w-full px-4 py-3 pr-10 bg-[#F7F7FB] rounded-lg text-[14px] text-[#111111] placeholder:text-[#999999] focus:outline-none focus:ring-2 focus:ring-[#6040B0] focus:bg-white transition-colors"
          />
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#999999]"
          >
            <path
              d="M9 17A8 8 0 109 1a8 8 0 000 16zM19 19l-4.35-4.35"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* 가격 범위 필터 (선택적) */}
      {showPriceRange && (
        <div className="flex items-center gap-2">
          <span className="text-[14px] text-[#555555]">가격 범위:</span>
          <select
            className="px-3 py-2 border border-[#E5E5EC] rounded-lg text-[14px] text-[#111111] focus:outline-none focus:border-[#6040B0]"
            onChange={(e) => {
              const value = e.target.value
              if (value === 'all') {
                onFilterChange?.({
                  ...filter,
                  priceRange: undefined,
                })
              } else {
                const [min, max] = value.split('-').map(Number)
                onFilterChange?.({
                  ...filter,
                  priceRange: { min, max },
                })
              }
            }}
          >
            <option value="all">전체</option>
            <option value="0-1000000">~100만원</option>
            <option value="1000000-5000000">100만원~500만원</option>
            <option value="5000000-10000000">500만원~1,000만원</option>
            <option value="10000000-999999999">1,000만원~</option>
          </select>
        </div>
      )}
    </div>
  )
}