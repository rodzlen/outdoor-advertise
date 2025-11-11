'use client'

import { useState, useEffect } from 'react'
import { useV1CampaignsMediaOptionsListQuery } from '@/generated/swagger/CampaignsMediaOptions/CampaignsMediaOptions.query'

interface Option {
  option_id: number
  price: number
  transmission_second: number
  transmission_per_day: number
  description?: string
  bus_stop?: {
    code: number
    name: string
  }
}

interface ChangeOptionModalProps {
  open: boolean
  onClose: () => void
  campaignId: number
  campaignItemId: number
  mediaName: string
  currentOptionIds?: number[]
  onConfirm: (optionIds: number[], selectedOptions: Option[]) => void
}

export function ChangeOptionModal({
  open,
  onClose,
  campaignId,
  campaignItemId,
  mediaName,
  currentOptionIds,
  onConfirm,
}: ChangeOptionModalProps) {
  const [selectedOptions, setSelectedOptions] = useState<Map<number, number>>(new Map())

  // 옵션 목록 조회
  const { data, isLoading } = useV1CampaignsMediaOptionsListQuery({
    variables: {
      campaignId,
      campaignItemId,
    },
    options: {
      enabled: open && !!campaignId && !!campaignItemId,
    },
  })

  // 현재 선택된 옵션으로 초기화
  useEffect(() => {
    if (currentOptionIds && data?.results) {
      const newMap = new Map<number, number>()
      
      currentOptionIds.forEach(optionId => {
        const option = (data.results as unknown as Option[]).find(o => o.option_id === optionId)
        if (option) {
          if (option.bus_stop?.code) {
            // 버스 정류장 매체: 정류장 코드를 키로 사용
            newMap.set(option.bus_stop.code, optionId)
          } else {
            // 다른 매체: 옵션 ID를 키로 사용 (단일 선택이므로 고정값 0 사용)
            newMap.set(0, optionId)
          }
        }
      })
      
      setSelectedOptions(newMap)
    }
  }, [currentOptionIds, data])

  const options: Option[] = (data?.results as unknown as Option[]) || []

  const handleSelectOption = (option: Option) => {
    const newMap = new Map(selectedOptions)
    
    if (option.bus_stop?.code) {
      // 버스 정류장 매체: 정류장별 선택
      const busStopCode = option.bus_stop.code
      
      // 이미 선택된 같은 옵션 클릭시 선택 해제
      if (newMap.get(busStopCode) === option.option_id) {
        newMap.delete(busStopCode)
      } else {
        // 같은 버스정류장의 다른 옵션 선택
        newMap.set(busStopCode, option.option_id)
      }
    } else {
      // 다른 매체: 단일 선택
      const key = 0 // 고정 키 사용
      
      // 이미 선택된 같은 옵션 클릭시 선택 해제
      if (newMap.get(key) === option.option_id) {
        newMap.delete(key)
      } else {
        // 새로운 옵션 선택 (기존 선택 대체)
        newMap.set(key, option.option_id)
      }
    }
    
    setSelectedOptions(newMap)
  }

  const handleConfirm = () => {
    const selectedOptionIds = Array.from(selectedOptions.values())
    const selectedOptionData = selectedOptionIds
      .map(id => options.find(opt => opt.option_id === id))
      .filter((opt): opt is Option => opt !== undefined)
    
    onConfirm(selectedOptionIds, selectedOptionData)
    onClose()
  }

  const totalPrice = Array.from(selectedOptions.values())
    .reduce((sum, optionId) => {
      const option = options.find(o => o.option_id === optionId)
      return sum + (option?.price || 0)
    }, 0)

  if (!open) return null

  return (
    <>
      {/* 배경 딤 처리 */}
      <div className="fixed inset-0 z-[60] bg-black/60" onClick={onClose} />

      {/* 모달 */}
      <div
        className="fixed top-1/2 left-1/2 z-[61] w-[90%] max-w-[440px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="relative flex h-[60px] items-center justify-center border-b border-gray-100 px-4">
          <h2 className="text-[16px] font-semibold text-gray-900">옵션 변경</h2>
          <button
            onClick={onClose}
            className="absolute left-4 rounded-full p-2 transition-colors hover:bg-gray-100"
            aria-label="닫기"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M15 18L9 12L15 6"
                stroke="#111111"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* 매체명 */}
        <div className="border-b border-gray-100 px-6 py-4">
          <p className="text-sm font-medium text-gray-900">{mediaName}</p>
        </div>

        {/* 옵션 리스트 */}
        <div className="max-h-[400px] overflow-y-auto px-6 py-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-gray-900" />
            </div>
          ) : options.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-500">
              사용 가능한 옵션이 없습니다.
            </div>
          ) : (
            <div className="space-y-3">
              {options.map((option) => {
                const isSelected = selectedOptions.get(option.bus_stop?.code || 0) === option.option_id
                return (
                  <button
                    key={option.option_id}
                    onClick={() => handleSelectOption(option)}
                    className={`w-full rounded-xl border-2 p-4 text-left transition-all ${
                      isSelected
                        ? 'border-brand-primary bg-brand-primary/5'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900">
                            {option.description || `${option.transmission_second}초 송출`}
                          </span>
                          {isSelected && (
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                              <circle cx="10" cy="10" r="10" fill="#6040B0" />
                              <path
                                d="M6 10L9 13L14 7"
                                stroke="white"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </div>
                        <div className="mt-1 space-y-1">
                          <p className="text-xs text-gray-600">
                            1일 {option.transmission_per_day.toLocaleString()}회 노출
                          </p>
                          {option.bus_stop && (
                            <p className="text-xs text-gray-500">
                              {option.bus_stop.name} ({option.bus_stop.code})
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-sm font-semibold text-gray-900">
                        월 {(option.price / 10000).toLocaleString()}만원
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* 하단: 총 금액 & 버튼 */}
        <div className="border-t border-gray-100 px-6 py-4">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm text-gray-600">선택한 옵션 총 금액</span>
            <span className="text-lg font-semibold text-gray-900">
              월 {(totalPrice / 10000).toLocaleString()}만원
            </span>
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 rounded-full border border-gray-300 bg-white py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              취소
            </button>
            <button
              onClick={handleConfirm}
              disabled={selectedOptions.size === 0}
              className="bg-brand-primary hover:bg-brand-primary-light flex-1 rounded-full py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              확인
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
