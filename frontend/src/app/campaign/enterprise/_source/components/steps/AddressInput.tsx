'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Search, X } from 'lucide-react'
import { useV1CampaignsLocaionSearchRetrieveQuery } from '@/generated/swagger/CampaignLocation/CampaignLocation.query'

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
  name?: string // auto-scroll을 위한 name 속성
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

  // 주소 검색 결과 관련 상태
  const [searchResults, setSearchResults] = useState<Address[]>([])
  const [showSearchResults, setShowSearchResults] = useState(false)

  // 드롭다운 ref
  const dropdownRef = useRef<HTMLDivElement>(null)

  // 디바운스를 위한 타이머 ref
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)

  // 인풋 ref
  const inputRef = useRef<HTMLInputElement>(null)

  const isMaxSelectionsReached = value.length >= maxAddresses

  // 바깥 클릭 시 드롭다운 닫기 (입력 필드는 제외)
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        // 클릭한 요소가 입력 필드인지 확인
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

  // 백엔드 지역 검색 API 사용
  const {
    data: locationData,
    isLoading,
    refetch,
  } = useV1CampaignsLocaionSearchRetrieveQuery({
    variables: {
      query: {
        keyword: inputValue.trim(),
      },
    },
    options: {
      enabled: false, // 수동으로 검색 실행
    },
  })

  const handleSearch = async () => {
    if (!inputValue.trim()) {
      setValidationError('지역명을 입력해주세요')
      return
    }

    if (inputValue.trim().length < 2) {
      setValidationError('최소 2자 이상 입력해주세요')
      return
    }

    if (value.length >= maxAddresses) {
      setValidationError(`최대 ${maxAddresses}개의 지역만 추가할 수 있습니다`)
      return
    }

    setValidationError(null)

    try {
      // 백엔드 API 호출
      const result = await refetch()

      if (!result.data || !result.data.results || result.data.results.length === 0) {
        setValidationError('검색 결과가 없습니다. 띄어쓰기 및 오타에 유의해 주세요.')
        setSearchResults([])
        setShowSearchResults(false)

        // 에러가 나와도 인풋에 포커스 유지
        setTimeout(() => {
          inputRef.current?.focus()
        }, 0)
        return
      }

      // API 응답의 results 배열을 Address 형식으로 변환
      const addressResults: Address[] = result.data.results.map((item, index) => ({
        id: `location-${Date.now()}-${index}`,
        address: item.address,
        city: item.location?.city || null,
        district: item.location?.district || null,
        town: item.location?.town || null,
      }))

      // 검색 결과 배열 설정
      setSearchResults(addressResults)
      setShowSearchResults(true)
      setValidationError(null)

      // 검색 후 인풋에 포커스 유지
      setTimeout(() => {
        inputRef.current?.focus()
      }, 0)
    } catch (error) {
      console.error('검색 실패:', error)
      setValidationError('검색 중 오류가 발생했습니다.')

      // 에러가 나와도 인풋에 포커스 유지
      setTimeout(() => {
        inputRef.current?.focus()
      }, 0)
    }
  }

  // 지역 선택
  const handleSelectLocation = (selectedAddress: Address) => {
    // 중복 체크 (주소 문자열로 체크)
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

    // 새 주소 추가
    const newAddress: Address = {
      ...selectedAddress,
      id: Date.now().toString(),
    }

    onChange([...value, newAddress])
    setInputValue('') // 입력 필드 초기화
    setShowSearchResults(false) // 검색 결과 닫기
    setSearchResults([]) // 검색 결과 초기화
    setValidationError(null) // 에러 메시지 클리어
  }

  const handleRemove = (id: string) => {
    onChange(value.filter((addr) => addr.id !== id))
    setValidationError(null)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSearch()
    }
  }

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

                // 기존 타이머 클리어
                if (debounceTimerRef.current) {
                  clearTimeout(debounceTimerRef.current)
                }

                // 300ms 후 자동 검색
                if (newValue.trim().length >= 2) {
                  debounceTimerRef.current = setTimeout(() => {
                    handleSearch()
                  }, 300)
                }
              }}
              onFocus={() => {
                setIsFocused(true)
                // 입력창 클릭 시 기존 검색 결과가 있으면 다시 표시
                if (searchResults.length > 0) {
                  setShowSearchResults(true)
                }
              }}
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
              disabled={isLoading || isMaxSelectionsReached}
            />

            {/* Loading Spinner */}
            {isLoading && (
              <div className="absolute top-1/2 right-4 -translate-y-1/2">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-300 border-t-black" />
              </div>
            )}
          </div>

          {/* 지역 검색 결과 드롭다운 */}
          {showSearchResults && searchResults.length > 0 && !isLoading && (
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
                    // mousedown 이벤트에서 preventDefault로 input blur 방지
                    e.preventDefault()
                  }}
                  onClick={() => {
                    handleSelectLocation(result)
                    // 선택 후 인풋으로 포커스 복귀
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
