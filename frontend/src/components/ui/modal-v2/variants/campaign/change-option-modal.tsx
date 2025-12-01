'use client'

import { useState, useEffect } from 'react'
import { useV1CampaignsMediaOptionsListQuery } from '@/generated/swagger/CampaignsMediaOptions/CampaignsMediaOptions.query'
import { calculateUnitPrice } from '@/lib/utils/price'

interface Option {
  option_id: number
  price: number
  transmission_second: number
  transmission_per_day: number
  description?: string
  bus_stop?: {
    code: string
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
  isBusStopSingle?: boolean  // 버스 단일 매체 여부
  periodType: string
  periodValue: number
  onConfirm: (optionIds: number[], selectedOptions: Option[]) => void
}

export function ChangeOptionModal({
  open,
  onClose,
  campaignId,
  campaignItemId,
  mediaName,
  currentOptionIds,
  isBusStopSingle = false,
  periodType,
  periodValue,
  onConfirm,
}: ChangeOptionModalProps) {
  const [selectedOptions, setSelectedOptions] = useState<Map<number | string, number[]>>(new Map())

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
      const newMap = new Map<number | string, number[]>()

      currentOptionIds.forEach((optionId) => {
        const option = (data.results as unknown as Option[]).find((o) => o.option_id === optionId)
        if (option) {
          if (option.bus_stop?.code) {
            // 버스 정류장 매체: 정류장 코드를 키로 사용 (다중 선택 지원)
            const busStopCode = option.bus_stop.code
            const existing = newMap.get(busStopCode) || []
            newMap.set(busStopCode, [...existing, optionId])
          } else {
            // 다른 매체: 옵션 ID를 키로 사용 (다중 선택 지원)
            const existing = newMap.get(0) || []
            newMap.set(0, [...existing, optionId])
          }
        }
      })

      setSelectedOptions(newMap)
    }
  }, [currentOptionIds, data])

  const options: Option[] = (data?.results as unknown as Option[]) || []

  const handleSelectOption = (option: Option) => {
    const newMap = new Map(selectedOptions)
    
    // 버스 단일 매체에서 정류장 옵션인 경우만 다중 선택
    const isMultiSelectEnabled = isBusStopSingle && option.bus_stop?.code

    if (isMultiSelectEnabled) {
      // 버스 단일 매체: 정류장별 다중 선택
      const busStopCode = option.bus_stop!.code
      const currentSelected = newMap.get(busStopCode) || []

      // 이미 선택된 옵션인지 확인
      if (currentSelected.includes(option.option_id)) {
        // 선택 해제
        const newSelected = currentSelected.filter(id => id !== option.option_id)
        if (newSelected.length === 0) {
          newMap.delete(busStopCode)
        } else {
          newMap.set(busStopCode, newSelected)
        }
      } else {
        // 새 옵션 추가
        newMap.set(busStopCode, [...currentSelected, option.option_id])
      }
    } else {
      // 기존 단일 선택 로직 (모든 다른 경우)
      const key = option.bus_stop?.code || 0

      // 이미 선택된 같은 옵션 클릭시 선택 해제
      const currentSelected = newMap.get(key) || []
      if (currentSelected.length > 0 && currentSelected[0] === option.option_id) {
        newMap.delete(key)
      } else {
        // 새로운 옵션 선택 (기존 선택 대체)
        newMap.set(key, [option.option_id])
      }
    }

    setSelectedOptions(newMap)
  }

  const handleConfirm = () => {
    // 모든 선택된 옵션 ID를 평면화
    const selectedOptionIds = Array.from(selectedOptions.values()).flat()
    const selectedOptionData = selectedOptionIds
      .map((id) => options.find((opt) => opt.option_id === id))
      .filter((opt): opt is Option => opt !== undefined)

    onConfirm(selectedOptionIds, selectedOptionData)
    onClose()
  }

  const totalPrice = Array.from(selectedOptions.values()).flat().reduce((sum, optionId) => {
    const option = options.find((o) => o.option_id === optionId)
    return sum + (option?.price || 0)
  }, 0)

  if (!open) return null

  return (
    <>
      {/* 배경 딤 처리 */}
      <div className="fixed inset-0 z-[200] bg-black/60" onClick={onClose} />

      {/* 모달 */}
      <div
        className="fixed top-1/2 left-1/2 z-[200] w-[90%] max-w-[440px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl bg-white"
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
                const selectedForThisGroup = selectedOptions.get(option.bus_stop?.code || 0) || []
                const isSelected = selectedForThisGroup.includes(option.option_id)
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
                            {option.bus_stop && option.bus_stop.code && ` (${option.bus_stop.code})`}
                          </p>
                          {option.bus_stop && option.bus_stop.name && (
                            <p className="text-xs text-gray-500">
                              {option.bus_stop.name}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-sm font-semibold text-gray-900">
                        {calculateUnitPrice(option.price, periodValue).toLocaleString()}원/{periodType}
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
              {calculateUnitPrice(totalPrice, periodValue).toLocaleString()}원/{periodType}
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
