'use client'

import React, { useState } from 'react'
import { Search, X } from 'lucide-react'
import { searchMultipleAddresses } from '@/services/location/naver-search.service'

interface Address {
  id: string
  address: string
  lat: string
  lon: string
  legalCode: string
  adminCode: string
  region: {
    sido: string
    sigungu: string
    dong: string
  }
}

interface AddressInputProps {
  value: Address[]
  onChange: (addresses: Address[]) => void
  error?: string
}

export function AddressInput({ value = [], onChange, error }: AddressInputProps) {
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [isFocused, setIsFocused] = useState(false)

  // 주소 검색 결과 관련 상태
  const [searchResults, setSearchResults] = useState<Address[]>([])
  const [showSearchResults, setShowSearchResults] = useState(false)

  // 로컬은 주소 1개만 선택 가능
  const hasAddress = value.length > 0

  const handleSearch = async () => {
    if (!inputValue.trim()) {
      setValidationError('주소를 입력해주세요')
      return
    }

    if (inputValue.trim().length < 2) {
      setValidationError('최소 2자 이상 입력해주세요')
      return
    }

    if (hasAddress) {
      setValidationError('이미 주소가 선택되었습니다. 기존 주소를 삭제하고 다시 검색해주세요.')
      return
    }

    setIsLoading(true)
    setValidationError(null)

    try {
      // 상세 주소 검색
      const results = await searchMultipleAddresses(inputValue)

      if (!results || results.length === 0) {
        setValidationError('검색 결과가 없습니다. 다른 검색어를 입력해주세요.')
        return
      }

      // Address 형식으로 변환
      const formattedResults: Address[] = results.map((result, index) => ({
        id: `search-${Date.now()}-${index}`,
        address: result.address,
        lat: result.lat,
        lon: result.lon,
        legalCode: result.legalCode,
        adminCode: result.adminCode,
        region: result.region,
      }))

      setSearchResults(formattedResults)
      setShowSearchResults(true)
      setValidationError(null)
    } catch (error) {
      console.error('검색 실패:', error)
      setValidationError('검색 중 오류가 발생했습니다.')
    } finally {
      setIsLoading(false)
    }
  }

  // 주소 선택
  const handleSelectAddress = (selectedAddress: Address) => {
    // 새 주소 추가 (로컬은 1개만)
    const newAddress: Address = {
      ...selectedAddress,
      id: Date.now().toString(),
    }

    onChange([newAddress])
    setInputValue('') // 입력 필드 초기화
    setShowSearchResults(false) // 검색 결과 닫기
    setSearchResults([]) // 검색 결과 초기화
    setValidationError(null) // 에러 메시지 클리어
  }

  const handleRemove = () => {
    onChange([])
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
        <div className="relative">
          <div className="relative">
            <Search
              className={`absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 transition-colors sm:left-4 sm:h-6 sm:w-6 ${
                isFocused ? 'text-neutral-900' : 'text-neutral-400'
              }`}
            />
            <input
              type="text"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value)
                setValidationError(null)
                setShowSearchResults(false)
                setSearchResults([])
              }}
              onFocus={() => {
                setIsFocused(true)
              }}
              onBlur={() => {
                setIsFocused(false)
              }}
              onKeyPress={handleKeyPress}
              placeholder={
                hasAddress
                  ? '이미 주소가 선택되었습니다'
                  : '정확한 주소를 입력하세요 (예: 서울시 강남구 테헤란로 152)'
              }
              className={`w-full rounded-[100px] border py-3 pr-14 pl-10 text-sm tracking-[-0.4px] transition-all duration-200 outline-none placeholder:text-neutral-400 hover:bg-neutral-50 sm:py-4 sm:pr-16 sm:pl-12 sm:text-base ${
                validationError || error
                  ? 'border-red-300 focus:border-red-500'
                  : isFocused
                    ? 'border-neutral-900'
                    : 'border-neutral-200'
              }`}
              disabled={isLoading || hasAddress}
            />

            {/* 검색 버튼 또는 Loading Spinner */}
            <div className="absolute top-1/2 right-3 -translate-y-1/2 sm:right-4">
              {isLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-300 border-t-black" />
              ) : (
                <button
                  type="button"
                  onClick={handleSearch}
                  disabled={hasAddress || !inputValue.trim()}
                  className="cursor-pointer  flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 text-white transition-colors hover:bg-neutral-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 sm:h-9 sm:w-9"
                  aria-label="주소 검색"
                >
                  <Search className="h-4 w-4 sm:h-5 sm:w-5" />
                </button>
              )}
            </div>
          </div>

          {/* 주소 검색 결과 드롭다운 */}
          {showSearchResults && searchResults.length > 0 && !isLoading && (
            <div className="absolute right-0 left-0 z-10 mt-2 max-h-[320px] overflow-hidden overflow-y-auto rounded-2xl border border-neutral-200 bg-white shadow-lg">
              {searchResults.map((result, index) => (
                <button
                  key={`${result.id}-${index}`}
                  type="button"
                  onClick={() => handleSelectAddress(result)}
                  className="w-full border-b border-neutral-100 px-6 py-3 text-left transition-colors duration-150 last:border-b-0 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                >
                  <div className="text-[16px] font-medium tracking-[-0.4px] text-neutral-800">
                    {result.address}
                  </div>
                  <div className="mt-1 text-sm text-neutral-500">
                    {result.region.sido} {result.region.sigungu}{' '}
                    {result.region.dong && `• ${result.region.dong}`}
                  </div>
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

      {/* 선택된 주소 표시 - Chips Style */}
      {hasAddress && (
        <div className="flex flex-wrap gap-2">
          <div className="inline-flex items-center gap-2 rounded-[100px] bg-neutral-50 px-5 py-3 text-[14px] tracking-[-0.35px] text-neutral-800">
            <span>{value[0].address}</span>
            <button
              onClick={handleRemove}
              className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors duration-150 hover:bg-gray-200 hover:text-neutral-800"
              aria-label="주소 제거"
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
