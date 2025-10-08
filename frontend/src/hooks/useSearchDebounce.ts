import { useState, useEffect, useRef, useCallback } from 'react'

export interface UseSearchDebounceOptions<T> {
  // 검색 함수
  searchFn: (query: string) => Promise<T[]>
  // 디바운스 지연 시간 (ms)
  delay?: number
  // 최소 검색 문자 수
  minLength?: number
  // 검색 결과 최대 개수
  maxResults?: number
}

export interface UseSearchDebounceResult<T> {
  // 검색 결과
  results: T[]
  // 로딩 상태
  isLoading: boolean
  // 드롭다운 표시 여부
  isDropdownOpen: boolean
  // 검색어 변경 핸들러
  handleSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  // 검색어 포커스 핸들러
  handleSearchFocus: () => void
  // 드롭다운 닫기
  closeDropdown: () => void
  // 검색어 설정
  setSearchQuery: (query: string) => void
  // 현재 검색어
  searchQuery: string
  // IME composition 상태 설정 (내부용)
  _setIsComposing: (isComposing: boolean) => void
}

/**
 * 한글 IME를 고려한 검색 디바운스 커스텀 훅
 *
 * @description
 * 한글, 일본어, 중국어와 같은 IME 입력 시 compositionstart/end 이벤트를 활용하여
 * 문자 조합이 완료된 후에만 검색을 트리거합니다.
 *
 * @example
 * const { results, isLoading, handleSearchChange } = useSearchDebounce({
 *   searchFn: searchLocationPreview,
 *   delay: 600,
 *   minLength: 2
 * })
 */
export function useSearchDebounce<T>({
  searchFn,
  delay = 600,
  minLength = 2,
  maxResults,
}: UseSearchDebounceOptions<T>): UseSearchDebounceResult<T> {
  const [searchQuery, setSearchQuery] = useState('')
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [results, setResults] = useState<T[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // IME 조합 중인지 추적
  const [isComposing, setIsComposing] = useState(false)

  // 디바운스 타이머 참조
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)

  // 검색 실행 함수
  const executeSearch = useCallback(
    async (query: string) => {
      // 빈 검색어 처리
      if (!query.trim()) {
        setResults([])
        setIsDropdownOpen(false)
        setIsLoading(false)
        return
      }

      // 최소 문자 수 체크
      if (query.trim().length < minLength) {
        setResults([])
        setIsDropdownOpen(false)
        setIsLoading(false)
        return
      }

      setIsLoading(true)

      try {
        console.log('🔍 [Search Debounce] Searching for:', query)

        const searchResults = await searchFn(query)

        console.log('✅ [Search Debounce] Results:', searchResults.length, 'items')

        // 최대 결과 수 제한
        const limitedResults = maxResults
          ? searchResults.slice(0, maxResults)
          : searchResults

        setResults(limitedResults)
        setIsDropdownOpen(limitedResults.length > 0)
      } catch (error) {
        console.error('❌ [Search Debounce] Error:', error)
        setResults([])
        setIsDropdownOpen(false)
      } finally {
        setIsLoading(false)
      }
    },
    [searchFn, minLength, maxResults]
  )

  // 검색어 변경 시 디바운스 적용
  useEffect(() => {
    // 이전 타이머 클리어
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    // IME 조합 중이면 검색하지 않음
    if (isComposing) {
      console.log('⏸️ [Search Debounce] IME composition in progress, skipping search')
      return
    }

    // 디바운스 타이머 설정
    debounceTimerRef.current = setTimeout(() => {
      executeSearch(searchQuery)
    }, delay)

    // 클린업 함수
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [searchQuery, isComposing, delay, executeSearch])

  // 검색어 변경 핸들러
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
  }, [])

  // 검색어 포커스 핸들러
  const handleSearchFocus = useCallback(() => {
    if (results.length > 0) {
      setIsDropdownOpen(true)
    }
  }, [results.length])

  // 드롭다운 닫기
  const closeDropdown = useCallback(() => {
    setIsDropdownOpen(false)
  }, [])

  // IME composition 이벤트 핸들러를 반환하여 컴포넌트에서 사용
  // 이 훅을 사용하는 컴포넌트에서 input에 직접 연결해야 함
  return {
    results,
    isLoading,
    isDropdownOpen,
    handleSearchChange,
    handleSearchFocus,
    closeDropdown,
    setSearchQuery,
    searchQuery,
    // IME 이벤트 핸들러를 위한 내부 상태 설정 함수도 노출
    _setIsComposing: setIsComposing,
  }
}
