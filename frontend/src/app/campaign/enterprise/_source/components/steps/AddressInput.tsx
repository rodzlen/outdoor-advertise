'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Search, X } from 'lucide-react'
import { useV1CampaignsLocationSearchRetrieveQuery } from '@/generated/swagger/CampaignLocation/CampaignLocation.query'

interface Address {
  id: string
  address: string
  city?: string | null
  district?: string | null
  town?: string | null
}

interface AddressInputProps {
  value: Address[]
  onChange: (addresses: Address[]) => void
  maxAddresses?: number
  error?: string
  name?: string
}

export function AddressInput({
  value = [],
  onChange,
  maxAddresses = 5,
  error,
  name,
}: AddressInputProps) {
  const [inputValue, setInputValue] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [isFocused, setIsFocused] = useState(false)

  // 실제 API 호출에 사용될 검색 키워드 (클로저 문제 해결용)
  const [searchKeyword, setSearchKeyword] = useState('')

  // 주소 검색 결과 관련 상태
  const [searchResults, setSearchResults] = useState<Address[]>([])
  const [showSearchResults, setShowSearchResults] = useState(false)

  const dropdownRef = useRef<HTMLDivElement>(null)
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const isMaxSelectionsReached = value.length >= maxAddresses

  // 바깥 클릭 시 드롭다운 닫기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        const isInputClick = (event.target as Element)?.closest('input')
        if (!isInputClick) {
          setShowSearchResults(false)
        }
      }
    }

    if (showSearchResults) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [showSearchResults, inputValue])

  // 컴포넌트 언마운트 시 타이머 클리어
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  // 백엔드 지역 검색 API - searchKeyword를 사용
  const {
    data: locationData,
    isLoading,
    isFetching,
  } = useV1CampaignsLocationSearchRetrieveQuery({
    variables: {
      query: {
        keyword: searchKeyword,
      },
    },
    options: {
      enabled: searchKeyword.length >= 2, // 2글자 이상일 때만 자동 실행
    },
  })

  // API 응답 처리
  useEffect(() => {
    if (!searchKeyword || searchKeyword.length < 2) return

    if (locationData?.results) {
      if (locationData.results.length === 0) {
        setValidationError('검색 결과가 없습니다. 띄어쓰기 및 오타에 유의해 주세요.')
        setSearchResults([])
        setShowSearchResults(false)
      } else {
        const addressResults: Address[] = locationData.results.map((item, index) => ({
          id: `location-${Date.now()}-${index}`,
          address: item.address,
          city: item.location?.city || null,
          district: item.location?.district || null,
          town: item.location?.town || null,
        }))

        setSearchResults(addressResults)
        setShowSearchResults(true)
        setValidationError(null)
      }

      // 검색 완료 후 포커스 유지 추가
      setTimeout(() => {
        inputRef.current?.focus()
      }, 0)
    }
  }, [locationData, searchKeyword])

  // 검색 실행 함수 - keyword를 파라미터로 받음
  const handleSearch = (keyword: string) => {
    if (!keyword) {
      setValidationError('지역명을 입력해주세요')
      return
    }

    if (keyword.length < 2) {
      setValidationError('최소 2자 이상 입력해주세요')
      return
    }

    if (value.length >= maxAddresses) {
      setValidationError(`최대 ${maxAddresses}개의 지역만 추가할 수 있습니다`)
      return
    }

    setValidationError(null)

    // 같은 키워드로 다시 검색하는 경우 - 캐시된 데이터 활용
    if (keyword === searchKeyword && locationData?.results) {
      if (locationData.results.length === 0) {
        setValidationError('검색 결과가 없습니다. 띄어쓰기 및 오타에 유의해 주세요.')
        setSearchResults([])
        setShowSearchResults(false)
      } else {
        const addressResults: Address[] = locationData.results.map((item, index) => ({
          id: `location-${Date.now()}-${index}`,
          address: item.address,
          city: item.location?.city || null,
          district: item.location?.district || null,
          town: item.location?.town || null,
        }))
        setSearchResults(addressResults)
        setShowSearchResults(true)
      }
      setTimeout(() => {
        inputRef.current?.focus()
      }, 0)
      return
    }

    setSearchKeyword(keyword)
  }

  // 지역 선택
  const handleSelectLocation = (selectedAddress: Address) => {
    const isDuplicate = value.some(
      (existingAddress) => existingAddress.address === selectedAddress.address
    )

    if (isDuplicate) {
      setValidationError('⚠️ 이미 추가된 지역입니다. 다른 지역을 선택해주세요.')
      return
    }

    if (value.length >= maxAddresses) {
      setValidationError(`최대 ${maxAddresses}개의 지역만 추가할 수 있습니다`)
      return
    }

    const newAddress: Address = {
      ...selectedAddress,
      id: Date.now().toString(),
    }

    onChange([...value, newAddress])
    setInputValue('')
    setSearchKeyword('') // 검색 키워드도 초기화
    setShowSearchResults(false)
    setSearchResults([])
    setValidationError(null)
  }

  const handleRemove = (id: string) => {
    onChange(value.filter((addr) => addr.id !== id))
    setValidationError(null)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSearch(inputValue.trim())
    }
  }

  // 로딩 상태는 isLoading 또는 isFetching 둘 다 체크
  const isSearching = isLoading || isFetching

  return (
    <div className="space-y-8">
      {/* 주소 입력 섹션 */}
      <div>
        <h3 className="mb-4 text-sm font-semibold tracking-[-0.4px] text-neutral-800 sm:mb-6 sm:text-base">
          광고가 집행될 지역을 입력해주세요
        </h3>
        <div className="relative" ref={dropdownRef}>
          <div className="relative">
            <Search
              className={`absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 transition-colors sm:left-4 sm:h-6 sm:w-6 ${
                isFocused ? 'text-neutral-900' : 'text-neutral-400'
              }`}
            />
            <input
              ref={inputRef}
              type="text"
              name={name}
              value={inputValue}
              onChange={(e) => {
                const newValue = e.target.value
                setInputValue(newValue)
                setValidationError(null)
                setShowSearchResults(false)

                // 입력이 2글자 미만이면 searchKeyword 초기화
                if (newValue.trim().length < 2) {
                  setSearchKeyword('')
                  setSearchResults([])
                }

                if (debounceTimerRef.current) {
                  clearTimeout(debounceTimerRef.current)
                }

                if (newValue.trim().length >= 2) {
                  debounceTimerRef.current = setTimeout(() => {
                    handleSearch(newValue.trim())
                  }, 300)
                }
              }}
              onFocus={() => {
                setIsFocused(true)
                if (searchResults.length > 0) {
                  setShowSearchResults(true)
                }
              }}
              onBlur={() => setIsFocused(false)}
              onKeyPress={handleKeyPress}
              placeholder={
                isMaxSelectionsReached
                  ? `최대 ${maxAddresses}개 지역까지 선택 가능합니다`
                  : '지역명을 입력하세요 (예: 서울특별시, 서울특별시 강남구, 강남구 삼성동)'
              }
              className={`w-full rounded-[100px] border py-3 pr-10 pl-10 text-sm tracking-[-0.4px] transition-all duration-200 outline-none placeholder:text-neutral-400 hover:bg-neutral-50 sm:py-4 sm:pr-12 sm:pl-12 sm:text-base ${
                validationError || error
                  ? 'border-red-300 focus:border-red-500'
                  : isFocused
                    ? 'border-neutral-900'
                    : 'border-neutral-200'
              }`}
              disabled={isSearching || isMaxSelectionsReached}
            />

            {/* Loading Spinner */}
            {isSearching && (
              <div className="absolute top-1/2 right-4 -translate-y-1/2">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-300 border-t-black" />
              </div>
            )}
          </div>

          {/* 지역 검색 결과 드롭다운 */}
          {showSearchResults && searchResults.length > 0 && !isSearching && (
            <div className="absolute right-0 left-0 z-10 mt-2 max-h-[320px] overflow-hidden overflow-y-auto rounded-2xl border border-neutral-200 bg-white shadow-lg">
              <div className="border-b border-neutral-100 bg-neutral-50 px-6 py-2">
                <p className="text-sm text-neutral-600">
                  검색 결과 {searchResults.length}개
                  {searchResults.length === 50 && (
                    <span className="ml-2 text-xs text-orange-600">
                      • 더 많은 결과가 있습니다. 상세한 주소로 검색해주세요
                    </span>
                  )}
                </p>
              </div>
              {searchResults.map((result, index) => (
                <button
                  key={`${result.id}-${index}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault()
                  }}
                  onClick={() => {
                    handleSelectLocation(result)
                    setTimeout(() => {
                      inputRef.current?.focus()
                    }, 0)
                  }}
                  className="w-full border-b border-neutral-100 px-6 py-3 text-left transition-colors duration-150 last:border-b-0 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                >
                  <div className="text-[16px] font-medium tracking-[-0.4px] text-neutral-800">
                    {result.address}
                  </div>
                  {(result.city || result.district || result.town) && (
                    <div className="mt-1 text-[14px] text-neutral-500">
                      {[result.city, result.district, result.town].filter(Boolean).join(' ')}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 에러 메시지 */}
        {(validationError || error) && (
          <p className="mt-2 px-4 text-sm text-red-600">{validationError || error}</p>
        )}
      </div>

      {/* 추가된 지역 목록 - Chips Style */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((address, index) => (
            <div
              key={`${address.id}-${index}`}
              className="inline-flex items-center gap-2 rounded-[100px] bg-neutral-50 px-5 py-3 text-[14px] tracking-[-0.35px] text-neutral-800"
            >
              <span>{address.address}</span>
              <button
                onClick={() => handleRemove(address.id)}
                className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors duration-150 hover:bg-gray-200 hover:text-neutral-800"
                aria-label={`${address.address} 제거`}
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

      {/* 안내 텍스트 */}
      {value.length > 0 && value.length < maxAddresses && (
        <div className="text-sm text-neutral-600">
          {value.length}/{maxAddresses}개 지역 추가됨
        </div>
      )}
    </div>
  )
}
