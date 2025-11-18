'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { Search, X } from 'lucide-react'
import {
  searchLocationPreview,
  getLocationDetail,
  type LocationPreview,
  type LocationDetail,
} from '@/services/location/naver-search.service'
import { useSearchDebounce } from '@/hooks/useSearchDebounce'

export interface LocationSelectorProps {
  // 선택된 지역들
  selectedAreas?: string[]
  // 지역 선택 시 콜백
  onLocationSelect?: (location: string) => void
  // 지역 상세 정보 선택 시 콜백
  onLocationDetailSelect?: (detail: LocationDetail) => void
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
  onLocationDetailSelect,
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
  const [isDetailLoading, setIsDetailLoading] = useState(false)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Create stable reference for selected areas
  const selectedAreasKey = selectedAreas.join(',')
  const selectedAreasSet = useMemo(() => new Set(selectedAreas), [selectedAreasKey])

  // 한글 IME를 고려한 검색 디바운스 훅
  const {
    results: rawSearchResults,
    isLoading,
    isDropdownOpen: hookDropdownOpen,
    handleSearchChange: hookHandleSearchChange,
    handleSearchFocus: hookHandleSearchFocus,
    closeDropdown,
    setSearchQuery,
    searchQuery,
    _setIsComposing,
  } = useSearchDebounce<LocationPreview>({
    searchFn: searchLocationPreview,
    delay: 600,
    minLength: 2,
    maxResults,
  })

  // Filter already selected locations in multi-select mode and check max limit
  const searchResults = useMemo(() => {
    if (allowMultiple) {
      return rawSearchResults.filter((result) => !selectedAreasSet.has(result.displayName))
    }
    return rawSearchResults
  }, [rawSearchResults, allowMultiple, selectedAreasSet])

  // Check if max selection limit reached
  const isMaxSelectionsReached = allowMultiple && selectedAreas.length >= 5

  // Control dropdown visibility based on hook state and selection state
  const isDropdownOpen = useMemo(() => {
    // Don't show dropdown if the search query matches the selected location in single selection mode
    if (!allowMultiple && selectedLocation && searchQuery === selectedLocation) {
      return false
    }
    return hookDropdownOpen && searchResults.length > 0
  }, [hookDropdownOpen, searchResults, allowMultiple, selectedLocation, searchQuery])

  // Update searchQuery when selectedLocation changes in single selection mode
  useEffect(() => {
    if (!allowMultiple && selectedLocation) {
      // Don't auto-fill search input for quick select options
      const isQuickSelectOption = ['대한민국 전 지역', '서울특별시', '부산광역시'].includes(selectedLocation)
      if (!isQuickSelectOption) {
        setSearchQuery(selectedLocation)
      }
    }
  }, [allowMultiple, selectedLocation, setSearchQuery])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target as Node)
      ) {
        closeDropdown()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [closeDropdown])

  // Handle quick select
  const handleQuickSelect = (value: string) => {
    // 다중 선택 모드에서 최대 제한 체크
    if (allowMultiple && selectedAreas.length >= 5 && !selectedAreas.includes(value)) {
      return
    }
    
    if (onLocationSelect) {
      onLocationSelect(value) // Send region name for UI display
    }
    setSearchQuery('')
    closeDropdown()
  }

  // Handle search result selection
  const handleSearchSelect = async (preview: LocationPreview) => {
    try {
      // 다중 선택 모드에서 최대 제한 체크
      if (allowMultiple && selectedAreas.length >= 5 && !selectedAreas.includes(preview.displayName)) {
        return
      }

      console.log('📍 [Location Selection] Selected preview:', preview)

      setIsDetailLoading(true)

      // Get detailed location information with legal/admin codes
      const detail = await getLocationDetail(preview)

      console.log('✅ [Location Selection] Detail loaded:', detail)
      console.log('🏛️ [Location Selection] Legal Code:', detail.legalCode)
      console.log('🏛️ [Location Selection] Admin Code:', detail.adminCode)
      console.log('🗺️ [Location Selection] Region:', detail.region)
      console.log('💾 [Store Save] Data to be saved:', {
        displayName: detail.displayName,
        displayAddress: detail.displayAddress,
        legalCode: detail.legalCode,
        adminCode: detail.adminCode,
        region: detail.region,
        coordinates: detail.coordinates,
      })

      // Call onLocationSelect with display name for store save
      if (onLocationSelect) {
        onLocationSelect(detail.displayName)
        console.log('✅ [Store Save] onLocationSelect called with:', detail.displayName)
      }

      // Call onLocationDetailSelect with full detail for store save
      if (onLocationDetailSelect) {
        onLocationDetailSelect(detail)
        console.log('✅ [Store Save] onLocationDetailSelect called with full detail:', detail)
      }

      if (!allowMultiple) {
        setSearchQuery(detail.displayName)
      } else {
        setSearchQuery('')
      }

      // Always close dropdown after selection
      closeDropdown()
      // Remove focus from input to prevent dropdown from reopening
      if (searchInputRef.current) {
        searchInputRef.current.blur()
      }
    } catch (error) {
      console.error('❌ [Location Selection] Failed to get detail:', error)
    } finally {
      setIsDetailLoading(false)
    }
  }

  // Handle removing selected location
  const handleRemoveLocation = (locationToRemove: string) => {
    if (onLocationRemove) {
      onLocationRemove(locationToRemove)
    }
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    hookHandleSearchChange(e)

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

  // IME composition 이벤트 핸들러
  const handleCompositionStart = () => {
    console.log('🎤 [IME] Composition started')
    _setIsComposing(true)
  }

  const handleCompositionEnd = () => {
    console.log('✅ [IME] Composition ended')
    // compositionEnd와 onChange 이벤트 타이밍 이슈 해결
    // onChange가 먼저 처리되도록 약간의 지연 추가
    setTimeout(() => {
      _setIsComposing(false)
    }, 0)
  }

  return (
    <div className="space-y-8">
      {/* 간편 선택 섹션 - 기업 광고주용 */}
      {showQuickSelect && (
        <div>
          <h3 className="mb-4 text-sm font-semibold tracking-[-0.4px] text-neutral-800 sm:mb-6 sm:text-base">
            간편 선택
          </h3>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <button
              onClick={() => handleQuickSelect('대한민국 전 지역')}
              className={`rounded-[100px] px-3 py-3 text-sm tracking-[-0.4px] transition-all sm:px-4 sm:py-4 sm:text-base md:px-5 ${
                selectedAreas.includes('대한민국 전 지역')
                  ? 'border-[1.5px] border-neutral-800 bg-white text-neutral-800'
                  : 'border border-neutral-200 bg-white text-neutral-600'
              }`}
            >
              대한민국 전 지역
            </button>
            <button
              onClick={() => handleQuickSelect('서울특별시')}
              className={`rounded-[100px] px-3 py-3 text-sm tracking-[-0.4px] transition-all sm:px-4 sm:py-4 sm:text-base md:px-5 ${
                selectedAreas.includes('서울특별시')
                  ? 'border-[1.5px] border-neutral-800 bg-white text-neutral-800'
                  : 'border border-neutral-200 bg-white text-neutral-600'
              }`}
            >
              서울
            </button>
            <button
              onClick={() => handleQuickSelect('부산광역시')}
              className={`rounded-[100px] px-3 py-3 text-sm tracking-[-0.4px] transition-all sm:px-4 sm:py-4 sm:text-base md:px-5 ${
                selectedAreas.includes('부산광역시')
                  ? 'border-[1.5px] border-neutral-800 bg-white text-neutral-800'
                  : 'border border-neutral-200 bg-white text-neutral-600'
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
          <h3 className="mb-4 text-sm font-semibold tracking-[-0.4px] text-neutral-800 sm:mb-6 sm:text-base">
            원하는 지역이 없으신가요?
          </h3>
        )}
        <div className="relative">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-neutral-400 sm:left-4 sm:h-6 sm:w-6" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              onCompositionStart={handleCompositionStart}
              onCompositionEnd={handleCompositionEnd}
              onFocus={hookHandleSearchFocus}
              placeholder={isMaxSelectionsReached ? "최대 5개 지역까지 선택 가능합니다" : searchPlaceholder}
              className="w-full rounded-[100px] border border-neutral-200 py-3 pr-10 pl-10 text-sm tracking-[-0.4px] transition-all duration-200 outline-none placeholder:text-neutral-400 focus:border-transparent focus:ring-2 focus:ring-[#111111] sm:py-4 sm:pr-12 sm:pl-12 sm:text-base"
              disabled={isLoading || isDetailLoading || isMaxSelectionsReached}
            />
            {/* Loading Spinner */}
            {(isLoading || isDetailLoading) && (
              <div className="absolute top-1/2 right-4 -translate-y-1/2">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-300 border-t-black" />
              </div>
            )}
            {/* Clear button for single selection */}
            {!allowMultiple && selectedLocation && !isLoading && !isDetailLoading && (
              <button
                type="button"
                onClick={handleClearSingleSelection}
                className="absolute top-1/2 right-4 -translate-y-1/2 rounded-full p-1 transition-colors hover:bg-gray-100"
              >
                <X className="h-4 w-4 text-neutral-500" />
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown */}
          {isDropdownOpen && searchResults.length > 0 && !isLoading && !isDetailLoading && (
            <div
              ref={dropdownRef}
              className="absolute right-0 left-0 z-10 mt-2 max-h-[320px] overflow-hidden overflow-y-auto rounded-2xl border border-neutral-200 bg-white shadow-lg"
            >
              {searchResults.map((result, index) => (
                <button
                  key={index}
                  onClick={() => handleSearchSelect(result)}
                  className="w-full border-b border-neutral-100 px-6 py-3 text-left transition-colors duration-150 last:border-b-0 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                >
                  <div className="text-[16px] font-medium tracking-[-0.4px] text-neutral-800">
                    {result.displayName}
                  </div>
                  <div className="mt-1 text-sm text-neutral-500">{result.displayAddress}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Selected Areas Display - Chips Style (다중 선택) */}
      {allowMultiple && selectedAreas.length > 0 && selectedDisplayStyle === 'chips' && (
        <div className="flex flex-wrap gap-2">
          {selectedAreas.map((area, index) => (
            <div
              key={index}
              className="inline-flex items-center gap-2 rounded-[100px] bg-neutral-50 px-5 py-3 text-[14px] tracking-[-0.35px] text-neutral-800"
            >
              <span>
                {area === '서울특별시' ? '서울' : 
                 area === '부산광역시' ? '부산' : area}
              </span>
              <button
                onClick={() => handleRemoveLocation(area)}
                className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors duration-150 hover:bg-gray-200 hover:text-neutral-800"
                aria-label={`${area} 제거`}
              >
                <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Selected Location Display - Single Selection (로컬 광고주) */}
      {!allowMultiple && selectedLocation && (
        <div className="flex flex-wrap gap-2 pt-6">
          <div className="inline-flex items-center gap-2 rounded-[100px] bg-neutral-50 px-5 py-3 text-[14px] tracking-[-0.35px] text-neutral-800">
            <span>{selectedLocation}</span>
            <button
              onClick={handleClearSingleSelection}
              className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors duration-150 hover:bg-gray-200 hover:text-neutral-800"
              aria-label={`${selectedLocation} 제거`}
            >
              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
