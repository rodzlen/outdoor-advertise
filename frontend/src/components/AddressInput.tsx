'use client'

import React, { useState } from 'react'
import { MapPin, Search, X, Plus, Bus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { geocodeFullAddress, searchMultipleAddresses } from '@/services/location/naver-search.service'
import { useV1AdminsBusStopsSearchListQuery } from '@/generated/swagger/AdminsBusStop/AdminsBusStop.query'
import type { BusStopSearchType } from '@/generated/swagger/@types/data-contracts'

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
  mode?: 'address' | 'busStop'  // 모드 추가
  name?: string  // auto-scroll을 위한 name 속성
}

export function AddressInput({
  value = [],
  onChange,
  error,
  mode = 'address',
  name
}: AddressInputProps) {
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [showBusStopResults, setShowBusStopResults] = useState(false)
  
  // 주소 검색 결과 관련 상태
  const [searchResults, setSearchResults] = useState<Address[]>([])
  const [showSearchResults, setShowSearchResults] = useState(false)

  // 버스정류장 검색
  const { data: busStopData, refetch: searchBusStops } = useV1AdminsBusStopsSearchListQuery({
    variables: {
      query: {
        search: inputValue.trim(),
        size: 10
      }
    },
    options: {
      enabled: false // 수동으로 호출
    }
  })

  const handleSearch = async () => {
    if (!inputValue.trim()) {
      setValidationError(mode as string === 'busStop' ? '정류장명을 입력해주세요' : '주소를 입력해주세요')
      return
    }

    setIsLoading(true)
    setValidationError(null)

    try {
      if (mode as string === 'busStop') {
        // 버스정류장 검색
        await searchBusStops()
        setShowBusStopResults(true)
      } else {
        // 주소 검색 - 여러 결과 표시
        const results = await searchMultipleAddresses(inputValue)
        
        if (!results || results.length === 0) {
          setValidationError('입력한 주소를 찾을 수 없습니다. 정확한 주소를 입력해주세요.')
          return
        }

        // 검색 결과를 Address 형식으로 변환
        const formattedResults: Address[] = results.map((result, index) => ({
          id: `search-${Date.now()}-${index}`,
          address: result.address,
          lat: result.lat,
          lon: result.lon,
          legalCode: result.legalCode,
          adminCode: result.adminCode,
          region: result.region
        }))

        setSearchResults(formattedResults)
        setShowSearchResults(true)
        setValidationError(null)
      }
    } catch (error) {
      console.error('검색 실패:', error)
      setValidationError('검색 중 오류가 발생했습니다.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSelectBusStop = (busStop: BusStopSearchType) => {
    // 중복 체크
    const isDuplicate = value.some(existingAddress => 
      existingAddress.legalCode === busStop.bus_stop_code
    )

    if (isDuplicate) {
      setValidationError('⚠️ 이미 추가된 정류장입니다. 다른 정류장을 선택해주세요.')
      return
    }

    // 버스정류장은 위도/경도 없이 정류장 코드만 사용
    const newAddress: Address = {
      id: busStop.bus_stop_id.toString(),
      address: `${busStop.bus_stop_name} (${busStop.bus_stop_code})`,
      lat: '0', // 버스는 좌표 불필요
      lon: '0', // 버스는 좌표 불필요
      legalCode: busStop.bus_stop_code, // 정류장 코드를 legalCode로 사용
      adminCode: '',
      region: {
        sido: '',
        sigungu: '',
        dong: ''
      }
    }

    onChange([...value, newAddress])
    setInputValue('')
    setShowBusStopResults(false)
    setValidationError(null) // 에러 메시지 클리어
  }

  // 주소 검색 결과에서 주소 선택
  const handleSelectAddress = (selectedAddress: Address) => {
    // 중복 체크
    const isDuplicate = value.some(existingAddress => 
      existingAddress.address === selectedAddress.address
    )

    if (isDuplicate) {
      setValidationError('⚠️ 이미 추가된 주소입니다. 다른 주소를 선택해주세요.')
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

  // 좌표 변경 핸들러
  const handleCoordinateChange = (index: number, field: 'lat' | 'lon', newValue: string) => {
    const updated = [...value]
    updated[index] = { ...updated[index], [field]: newValue }
    onChange(updated)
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
            {mode as string === 'busStop' ? (
              <Bus className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            ) : (
              <MapPin className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            )}
            <input
              type="text"
              name={name}
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value)
                setValidationError(null)
                if (mode as string === 'busStop') {
                  setShowBusStopResults(false)
                } else {
                  setShowSearchResults(false) // 주소 검색 결과 닫기
                  setSearchResults([]) // 검색 결과 초기화
                }
              }}
              onKeyPress={handleKeyPress}
              placeholder={
                mode as string === 'busStop' 
                  ? "정류장명을 입력하세요 (예: 강남역)" 
                  : "정확한 주소를 입력하세요 (예: 서울시 강남구 테헤란로 152)"
              }
              className={`w-full pl-10 pr-4 py-2 border rounded-md focus:ring-2 ${
                (validationError || error) 
                  ? 'border-red-300 focus:ring-red-500 focus:border-red-500' 
                  : 'border-gray-300 focus:ring-purple-500 focus:border-purple-500'
              }`}
              disabled={isLoading}
            />
            
            {/* 주소 검색 결과 드롭다운 */}
            {showSearchResults && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-md shadow-lg z-10 max-h-64 overflow-y-auto">
                {searchResults.map((address, index) => (
                  <button
                    key={`${address.id}-${index}`}
                    type="button"
                    onClick={() => handleSelectAddress(address)}
                    className="w-full p-3 text-left hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0"
                    disabled={isLoading}
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {address.address}
                        </p>
                        <p className="text-xs text-gray-500">
                          {address.region.sido} {address.region.sigungu} {address.region.dong && `• ${address.region.dong}`}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button
            type="button"
            onClick={handleSearch}
            disabled={isLoading || !inputValue.trim()}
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
        <p className="mt-1 text-sm text-gray-500">
          {value.length === 0
            ? mode as string === 'busStop'
              ? '버스정류장을 검색하여 추가해주세요.'
              : '매체가 설치될 정확한 주소를 입력해주세요.'
            : `${value.length}개 ${mode as string === 'busStop' ? '정류장' : '주소'} 추가됨`
          }
        </p>
      </div>

      {/* 버스정류장 검색 결과 */}
      {mode as string === 'busStop' && showBusStopResults && busStopData && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-700">검색 결과</p>
            <button
              type="button"
              onClick={() => setShowBusStopResults(false)}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              닫기 ✕
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto space-y-1 border border-gray-200 rounded-md">
            {busStopData.results.length === 0 ? (
              <div className="p-3 text-sm text-gray-500 text-center">
                검색 결과가 없습니다.
              </div>
            ) : (
              busStopData.results.map((busStop) => (
                <button
                  key={busStop.bus_stop_id}
                  type="button"
                  onClick={() => handleSelectBusStop(busStop)}
                  className="w-full p-3 text-left hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0"
                  disabled={isLoading}
                >
                  <div className="flex items-center gap-2">
                    <Bus className="h-4 w-4 text-blue-500 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {busStop.bus_stop_name}
                      </p>
                      <p className="text-xs text-gray-500">
                        정류장 코드: {busStop.bus_stop_code}
                      </p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}


      {/* 추가된 주소 목록 */}
      {value.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">추가된 주소</p>
          <div className="space-y-2">
            {value.map((address, index) => (
              <div
                key={`${address.id}-${index}`}
                className="p-3 bg-gray-50 rounded-md border border-gray-200"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{address.address}</p>
                  <button
                    type="button"
                    onClick={() => handleRemove(address.id)}
                    className="ml-2 p-1 text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* 좌표 수정 (address 모드일 때만) */}
                {mode === 'address' && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-gray-500">위도</label>
                      <input
                        type="number"
                        step="any"
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500 focus:border-purple-500"
                        value={address.lat}
                        onChange={(e) => handleCoordinateChange(index, 'lat', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-500">경도</label>
                      <input
                        type="number"
                        step="any"
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500 focus:border-purple-500"
                        value={address.lon}
                        onChange={(e) => handleCoordinateChange(index, 'lon', e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}