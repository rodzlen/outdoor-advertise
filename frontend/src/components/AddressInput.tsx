'use client'

import React, { useState } from 'react'
import { MapPin, Search, X, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { geocodeFullAddress } from '@/services/location/naver-search.service'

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

  const handleSearch = async () => {
    if (!inputValue.trim()) {
      setValidationError('주소를 입력해주세요')
      return
    }

    if (value.length >= maxAddresses) {
      setValidationError(`최대 ${maxAddresses}개의 주소만 추가할 수 있습니다`)
      return
    }

    setIsLoading(true)
    setValidationError(null)

    try {
      const result = await geocodeFullAddress(inputValue)
      
      if (!result) {
        setValidationError('입력한 주소를 찾을 수 없습니다. 정확한 주소를 입력해주세요.')
        return
      }

      // 중복 체크
      if (value.some(addr => addr.legalCode === result.legalCode)) {
        setValidationError('이미 추가된 주소입니다.')
        return
      }

      // 새 주소 추가
      const newAddress: Address = {
        id: Date.now().toString(),
        ...result
      }

      onChange([...value, newAddress])
      setInputValue('') // 입력 필드 초기화
    } catch (error) {
      console.error('주소 검색 실패:', error)
      setValidationError('주소 검색 중 오류가 발생했습니다.')
    } finally {
      setIsLoading(false)
    }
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
    <div className="space-y-4">
      {/* 주소 입력 필드 */}
      <div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <MapPin className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value)
                setValidationError(null)
              }}
              onKeyPress={handleKeyPress}
              placeholder="정확한 주소를 입력하세요 (예: 서울시 강남구 테헤란로 152)"
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              disabled={isLoading || value.length >= maxAddresses}
            />
          </div>
          <Button
            type="button"
            onClick={handleSearch}
            disabled={isLoading || !inputValue.trim() || value.length >= maxAddresses}
            className="px-4"
          >
            {isLoading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Plus className="h-5 w-5" />
            )}
          </Button>
        </div>
        
        {/* 에러 메시지 */}
        {(validationError || error) && (
          <p className="mt-1 text-sm text-red-600">
            {validationError || error}
          </p>
        )}
        
        {/* 안내 텍스트 */}
        {value.length < maxAddresses && (
          <p className="mt-1 text-sm text-gray-500">
            {value.length === 0 
              ? '매체가 설치될 정확한 주소를 입력해주세요.'
              : `${value.length}/${maxAddresses}개 주소 추가됨`
            }
          </p>
        )}
      </div>

      {/* 추가된 주소 목록 */}
      {value.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">추가된 주소</p>
          <div className="space-y-2">
            {value.map((address) => (
              <div
                key={address.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-md border border-gray-200"
              >
                <div className="flex-1">
                  <p className="text-sm font-medium">{address.address}</p>
                  <p className="text-xs text-gray-500">
                    {address.region.sido} {address.region.sigungu} {address.region.dong} | 
                    법정동코드: {address.legalCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(address.id)}
                  className="ml-2 p-1 text-gray-400 hover:text-red-600 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 최대 개수 도달 안내 */}
      {value.length >= maxAddresses && (
        <p className="text-sm text-amber-600 bg-amber-50 p-2 rounded">
          최대 {maxAddresses}개의 주소를 모두 추가했습니다.
        </p>
      )}
    </div>
  )
}