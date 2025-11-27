'use client'

import React, { useState } from 'react'
import { Search, X } from 'lucide-react'
import { 
  searchMultipleAddresses
} from '@/services/location/naver-search.service'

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
  maxAddresses?: number
  error?: string
}

export function AddressInput({ 
  value = [], 
  onChange, 
  maxAddresses = 5,
  error
}: AddressInputProps) {
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  
  // 주소 검색 결과 관련 상태
  const [searchResults, setSearchResults] = useState<Address[]>([])
  const [showSearchResults, setShowSearchResults] = useState(false)

  const isMaxSelectionsReached = value.length >= maxAddresses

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

    setIsLoading(true)
    setValidationError(null)

    try {
      // 지역명 검색
      const results = await searchMultipleAddresses(inputValue)
      
      if (!results || results.length === 0) {
        setValidationError('검색 결과가 없습니다. 다른 검색어를 입력해주세요.')
        return
      }

      // 동 단위로 중복 제거 및 포맷팅
      const uniqueResults = new Map<string, Address>()
      
      results.forEach(result => {
        // 지역 정보에서 동 이름 가져오기
        let dongName = ''
        
        // 1. address에서 동 이름 찾기 (법정동)
        const addressParts = result.address.split(' ')
        for (let i = 0; i < addressParts.length; i++) {
          if (addressParts[i].endsWith('동') || addressParts[i].endsWith('가')) {
            dongName = addressParts[i]
            break
          }
        }
        
        // 2. 동 이름을 못 찾았으면 region.dong 사용 (행정동)
        if (!dongName && result.region.dong) {
          dongName = result.region.dong
        }
        
        // 동 단위까지의 주소 생성
        const dongAddress = dongName 
          ? `${result.region.sido} ${result.region.sigungu} ${dongName}`
          : `${result.region.sido} ${result.region.sigungu}`
        
        // 법정동코드로 중복 체크
        const dongCode = result.legalCode.substring(0, 8) + '00' // 동 단위 법정동코드
        
        if (!uniqueResults.has(dongCode)) {
          uniqueResults.set(dongCode, {
            ...result,
            id: `dong-${dongCode}`,
            address: dongAddress
          })
        }
      })

      const uniqueResultsArray = Array.from(uniqueResults.values())
      setSearchResults(uniqueResultsArray)
      setShowSearchResults(true)
      setValidationError(null)
    } catch (error) {
      console.error('검색 실패:', error)
      setValidationError('검색 중 오류가 발생했습니다.')
    } finally {
      setIsLoading(false)
    }
  }

  // 지역 선택
  const handleSelectLocation = (selectedAddress: Address) => {
    // 중복 체크 (동일한 법정동코드 앞 8자리로 체크)
    const selectedDongCode = selectedAddress.legalCode.substring(0, 8)
    const isDuplicate = value.some(existingAddress => 
      existingAddress.legalCode.substring(0, 8) === selectedDongCode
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
      id: Date.now().toString()
    }

    onChange([...value, newAddress])
    setInputValue('') // 입력 필드 초기화
    setShowSearchResults(false) // 검색 결과 닫기
    setSearchResults([]) // 검색 결과 초기화
    setValidationError(null) // 에러 메시지 클리어
  }

  const handleRemove = (id: string) => {
    onChange(value.filter(addr => addr.id !== id))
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
        <div className="relative">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-neutral-400 sm:left-4 sm:h-6 sm:w-6" />
            <input
              type="text"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value)
                setValidationError(null)
                setShowSearchResults(false)
                setSearchResults([])
              }}
              onKeyPress={handleKeyPress}
              placeholder={
                isMaxSelectionsReached 
                  ? `최대 ${maxAddresses}개 지역까지 선택 가능합니다`
                  : "지역명을 입력하세요 (예: 강남구, 금광동)"
              }
              className={`w-full rounded-[100px] border py-3 pr-10 pl-10 text-sm tracking-[-0.4px] transition-all duration-200 outline-none placeholder:text-neutral-400 sm:py-4 sm:pr-12 sm:pl-12 sm:text-base ${
                (validationError || error) 
                  ? 'border-red-300 focus:border-transparent focus:ring-2 focus:ring-red-500' 
                  : 'border-neutral-200 focus:border-transparent focus:ring-2 focus:ring-[#111111]'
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
              {searchResults.map((result, index) => (
                <button
                  key={`${result.id}-${index}`}
                  type="button"
                  onClick={() => handleSelectLocation(result)}
                  className="w-full border-b border-neutral-100 px-6 py-3 text-left transition-colors duration-150 last:border-b-0 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                >
                  <div className="text-[16px] font-medium tracking-[-0.4px] text-neutral-800">
                    {result.address}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
        
        {/* 에러 메시지 */}
        {(validationError || error) && (
          <p className="mt-2 text-sm text-red-600 px-4">
            {validationError || error}
          </p>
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