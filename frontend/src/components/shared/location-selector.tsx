'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { Search, X } from 'lucide-react'
import { MOCK_LOCATIONS } from '@/constants/locations'

export interface LocationSelectorProps {
  // 선택된 지역들
  selectedAreas?: string[]
  // 지역 선택 시 콜백
  onLocationSelect?: (location: string) => void
  // 지역 제거 시 콜백
  onLocationRemove?: (location: string) => void
  // 빠른 선택 옵션 표시 여부
  showQuickSelect?: boolean
  // 다중 선택 허용 여부
  allowMultiple?: boolean
  // 검색 플레이스홀더
  searchPlaceholder?: string
  // 최대 검색 결과 수
  maxResults?: number
  // 선택된 지역 표시 스타일
  selectedDisplayStyle?: 'chips' | 'list'
  // 초기 검색어
  initialSearchQuery?: string
  // 단일 선택 모드에서 선택된 지역
  selectedLocation?: string | null
  // 검색어 변경 콜백
  onSearchQueryChange?: (query: string) => void
}

const EMPTY_ARRAY: string[] = []

export function LocationSelector({
  selectedAreas = EMPTY_ARRAY,
  onLocationSelect,
  onLocationRemove,
  showQuickSelect = false,
  allowMultiple = false,
  searchPlaceholder = '원하는 지역을 직접 검색해 보세요.',
  maxResults = 8,
  selectedDisplayStyle = 'chips',
  initialSearchQuery = '',
  selectedLocation,
  onSearchQueryChange,
}: LocationSelectorProps) {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery || '')
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [filteredLocations, setFilteredLocations] = useState<string[]>([])
  const [selectedQuickOption, setSelectedQuickOption] = useState<string | null>(null)

  // Update searchQuery when selectedLocation changes in single selection mode
  useEffect(() => {
    if (!allowMultiple && selectedLocation) {
      setSearchQuery(selectedLocation)
    }
  }, [allowMultiple, selectedLocation])

  const searchInputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Create stable reference for selected areas - use JSON.stringify for deep comparison
  const selectedAreasKey = selectedAreas.join(',')
  const selectedAreasSet = useMemo(() => new Set(selectedAreas), [selectedAreasKey])

  // Filter locations based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredLocations([])
      setIsDropdownOpen(false)
      return
    }

    // Don't show dropdown if the search query matches the selected location in single selection mode
    if (!allowMultiple && selectedLocation && searchQuery === selectedLocation) {
      setFilteredLocations([])
      setIsDropdownOpen(false)
      return
    }

    const filtered = MOCK_LOCATIONS
      .filter(location => {
        const isMatch = location.toLowerCase().includes(searchQuery.toLowerCase())
        if (allowMultiple) {
          return isMatch && !selectedAreasSet.has(location)
        }
        return isMatch
      })
      .slice(0, maxResults)

    setFilteredLocations(filtered)
    setIsDropdownOpen(filtered.length > 0)
  }, [searchQuery, selectedAreasSet, allowMultiple, maxResults, selectedLocation])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  // Handle quick select
  const handleQuickSelect = (value: string) => {
    if (onLocationSelect) {
      onLocationSelect(value)
    }
    setSelectedQuickOption(value)
    setSearchQuery('')
    setIsDropdownOpen(false)
  }

  // Handle search result selection
  const handleSearchSelect = (location: string) => {
    if (onLocationSelect) {
      onLocationSelect(location)
    }

    if (!allowMultiple) {
      setSearchQuery(location)
    } else {
      setSearchQuery('')
    }

    setSelectedQuickOption(null)
    // Always close dropdown after selection
    setIsDropdownOpen(false)
    // Remove focus from input to prevent dropdown from reopening
    if (searchInputRef.current) {
      searchInputRef.current.blur()
    }
  }

  // Handle removing selected location
  const handleRemoveLocation = (locationToRemove: string) => {
    if (onLocationRemove) {
      onLocationRemove(locationToRemove)
    }

    if (locationToRemove === selectedQuickOption) {
      setSelectedQuickOption(null)
    }
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchQuery(value)

    if (onSearchQueryChange) {
      onSearchQueryChange(value)
    }

    if (!allowMultiple && !value.trim() && onLocationRemove && selectedLocation) {
      onLocationRemove(selectedLocation)
    }
  }

  const handleClearSingleSelection = () => {
    setSearchQuery('')
    if (onLocationRemove && selectedLocation) {
      onLocationRemove(selectedLocation)
    }
  }

  return (
    <div className="space-y-8">
      {/* 간편 선택 섹션 - 기업 광고주용 */}
      {showQuickSelect && (
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-neutral-800 mb-4 sm:mb-6 tracking-[-0.4px]">간편 선택</h3>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <button
              onClick={() => handleQuickSelect('대한민국 전 지역')}
              className={`px-3 sm:px-4 md:px-5 py-3 sm:py-4 rounded-[100px] text-sm sm:text-base transition-all tracking-[-0.4px] ${
                selectedQuickOption === '대한민국 전 지역'
                  ? 'bg-white text-neutral-800 border-[1.5px] border-neutral-800'
                  : 'bg-white text-neutral-600 border border-neutral-200'
              }`}
            >
              대한민국 전 지역
            </button>
            <button
              onClick={() => handleQuickSelect('서울특별시')}
              className={`px-3 sm:px-4 md:px-5 py-3 sm:py-4 rounded-[100px] text-sm sm:text-base transition-all tracking-[-0.4px] ${
                selectedQuickOption === '서울특별시'
                  ? 'bg-white text-neutral-800 border-[1.5px] border-neutral-800'
                  : 'bg-white text-neutral-600 border border-neutral-200'
              }`}
            >
              서울
            </button>
            <button
              onClick={() => handleQuickSelect('부산광역시')}
              className={`px-3 sm:px-4 md:px-5 py-3 sm:py-4 rounded-[100px] text-sm sm:text-base transition-all tracking-[-0.4px] ${
                selectedQuickOption === '부산광역시'
                  ? 'bg-white text-neutral-800 border-[1.5px] border-neutral-800'
                  : 'bg-white text-neutral-600 border border-neutral-200'
              }`}
            >
              부산
            </button>
          </div>
        </div>
      )}

      {/* Search Section */}
      <div>
        {showQuickSelect && (
          <h3 className="text-sm sm:text-base font-semibold text-neutral-800 mb-4 sm:mb-6 tracking-[-0.4px]">
            원하는 지역이 없으신가요?
          </h3>
        )}
        <div className="relative">
          <div className="relative">
            <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-5 sm:w-6 h-5 sm:h-6 text-neutral-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              onFocus={() => {
                if (filteredLocations.length > 0) {
                  setIsDropdownOpen(true)
                }
              }}
              placeholder={searchPlaceholder}
              className="w-full pl-10 sm:pl-12 pr-3 sm:pr-4 py-3 sm:py-4 border border-neutral-200 rounded-[100px] focus:ring-2 focus:ring-[#111111] focus:border-transparent outline-none transition-all duration-200 text-sm sm:text-base placeholder:text-neutral-400 tracking-[-0.4px]"
            />
            {!allowMultiple && selectedLocation && (
              <button
                type="button"
                onClick={handleClearSingleSelection}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-4 h-4 text-neutral-500" />
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown */}
          {isDropdownOpen && filteredLocations.length > 0 && (
            <div
              ref={dropdownRef}
              className="absolute z-10 left-0 right-0 mt-2 bg-white border border-neutral-200 rounded-2xl shadow-lg overflow-hidden max-h-[320px] overflow-y-auto"
            >
              {filteredLocations.map((location, index) => (
                <button
                  key={index}
                  onClick={() => handleSearchSelect(location)}
                  className="w-full text-left px-6 py-3 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition-colors duration-150 border-b border-neutral-100 last:border-b-0"
                >
                  <span className="text-neutral-800 text-[16px] tracking-[-0.4px]">{location}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Selected Areas Display - Chips Style (다중 선택) */}
      {allowMultiple &&
       selectedAreas.length > 0 &&
       selectedDisplayStyle === 'chips' &&
       selectedAreas.some(area => !['대한민국 전 지역', '서울특별시', '부산광역시'].includes(area)) && (
        <div className="flex flex-wrap gap-2 pt-6">
          {selectedAreas
            .filter(area => !['대한민국 전 지역', '서울특별시', '부산광역시'].includes(area))
            .map((area, index) => (
              <div
                key={index}
                className="inline-flex items-center gap-2 px-5 py-3 bg-neutral-50 text-neutral-800 rounded-[100px] text-[14px] tracking-[-0.35px]"
              >
                <span>{area}</span>
                <button
                  onClick={() => handleRemoveLocation(area)}
                  className="flex-shrink-0 w-5 h-5 rounded-full hover:bg-gray-200 text-neutral-500 hover:text-neutral-800 flex items-center justify-center transition-colors duration-150"
                  aria-label={`${area} 제거`}
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
        </div>
      )}

      {/* Selected Location Display - Single Selection (로컬 광고주) */}
      {!allowMultiple && selectedLocation && (
        <div className="flex flex-wrap gap-2 pt-6">
          <div className="inline-flex items-center gap-2 px-5 py-3 bg-neutral-50 text-neutral-800 rounded-[100px] text-[14px] tracking-[-0.35px]">
            <span>{selectedLocation}</span>
            <button
              onClick={handleClearSingleSelection}
              className="flex-shrink-0 w-5 h-5 rounded-full hover:bg-gray-200 text-neutral-500 hover:text-neutral-800 flex items-center justify-center transition-colors duration-150"
              aria-label={`${selectedLocation} 제거`}
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}