'use client'

import { useState, useEffect } from 'react'
import { Plus, Minus, ArrowLeft } from 'lucide-react'
import { useV1AdminsMediasOptionsListQuery } from '@/generated/swagger/AdminsMediaOptions/AdminsMediaOptions.query'
import { useV1AdminsCampaignsMediaUpdatePartialUpdateMutation } from '@/generated/swagger/AdminsCampaign/AdminsCampaign.query'
import { useNotification } from '@/app/(admin)/admin/_components/notification'
// import type {
//   PeriodTypeDeeEnumType,
// } from '@/generated/swagger/@types/data-contracts'

interface Option {
  option_id: number
  price: number
  origin_period_value: number
  transmission_second: number
  transmission_per_day: number
  description?: string
  period_value: number
  period_type: string
  bus_stop_info?: {
    bus_stop_id: number
    code: number
    name: string
  }
}

interface MediaInfo {
  media_id: number
  name: string
  options: Array<{
    option_id: number
    price: number
    origin_period_value: number
    period_value: number
    period_type: string
    description?: string
  }>
}

interface EditMediaModalProps {
  open: boolean
  onClose: () => void
  campaignId: number
  mediaInfo: MediaInfo
  onSuccess: () => void
}

export function EditMediaModal({
  open,
  onClose,
  campaignId,
  mediaInfo,
  onSuccess,
}: EditMediaModalProps) {
  const { addNotification } = useNotification()

  const [selectedOptions, setSelectedOptions] = useState<Map<number, number>>(new Map())
  const [duration, setDuration] = useState(1) // 광고 진행 기간 (개월)

  // 매체의 사용 가능한 옵션 목록 조회
  const { data: optionsData, isLoading: isLoadingOptions } = useV1AdminsMediasOptionsListQuery({
    variables: {
      mediaId: mediaInfo.media_id,
    },
    options: {
      enabled: open && !!mediaInfo.media_id,
    },
  })

  // 매체 수정 뮤테이션
  const updateMediaMutation = useV1AdminsCampaignsMediaUpdatePartialUpdateMutation({
    options: {
      onSuccess: () => {
        onSuccess()
        handleClose()
        addNotification({
          type: 'success',
          title: '매체 수정 완료',
          message: '매체 옵션이 성공적으로 수정되었습니다.',
        })
      },
      onError: (error: any) => {
        console.error('Failed to update media:', error)

        let message = '매체 수정에 실패했습니다. 다시 시도해주세요.'

        // 에러 메시지 파싱
        const errorData = error.response?.data
        if (errorData?.error && typeof errorData.error === 'string') {
          if (errorData.error.includes('에러 메시지 패턴')) {
            message = '사용자 친화적인 메시지'
          }
        }

        addNotification({
          type: 'error',
          title: '매체 수정 실패',
          message: message,
        })
      },
    },
  })

  // 현재 매체의 옵션으로 초기화
  useEffect(() => {
    if (open && mediaInfo.options.length > 0 && optionsData?.results) {
      const newMap = new Map<number, number>()
      const availableOptions = optionsData.results as unknown as Option[]

      // 기존 선택된 옵션들을 찾아서 초기화
      mediaInfo.options.forEach((selectedOption) => {
        const matchingOption = availableOptions.find(
          (opt) => opt.option_id === selectedOption.option_id
        )

        if (matchingOption) {
          if (matchingOption.bus_stop_info?.code) {
            // 버스 정류장 매체: option_id를 키로 사용
            newMap.set(selectedOption.option_id, selectedOption.option_id)
          } else {
            // 다른 매체: 고정 키 0 사용
            newMap.set(0, selectedOption.option_id)
          }
        }
      })

      setSelectedOptions(newMap)
      // period_value로 초기화하되, origin_period_value 이상이어야 함
      const initialDuration = Math.max(
        mediaInfo.options[0].period_value || 1,
        ...mediaInfo.options.map((opt) => opt.origin_period_value || 1)
      )
      setDuration(initialDuration)
    }
  }, [open, mediaInfo, optionsData])

  // API 응답에 origin_period_value를 추가
  const options: Option[] = ((optionsData?.results as unknown as Option[]) || []).map((opt) => {
    const mediaOption = mediaInfo.options.find((mo) => mo.option_id === opt.option_id)
    return {
      ...opt,
      origin_period_value: mediaOption?.origin_period_value || opt.origin_period_value || 1,
    }
  })

  const handleClose = () => {
    setSelectedOptions(new Map())
    setDuration(1)
    onClose()
  }

  const handleOptionSelect = (option: Option) => {
    const newMap = new Map(selectedOptions)

    if (option.bus_stop_info?.code) {
      // 버스 정류장 매체: 다중 선택 가능
      if (newMap.has(option.option_id)) {
        // 이미 선택된 옵션이면 제거
        newMap.delete(option.option_id)
      } else {
        // 새 옵션 추가
        newMap.set(option.option_id, option.option_id)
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

  // 최소 기간 계산 (선택된 옵션들 중 가장 큰 origin_period_value)
  const minDuration = Math.max(
    ...Array.from(selectedOptions.values()).map((optionId) => {
      const option = options.find((o) => o.option_id === optionId)
      return option?.origin_period_value || 1
    }),
    1 // 최소 1
  )

  const handleDurationChange = (newDuration: number) => {
    if (newDuration >= minDuration && newDuration <= 12) {
      setDuration(newDuration)
    }
  }

  const handleConfirm = () => {
    if (selectedOptions.size === 0) {
      addNotification({
        type: 'warning',
        title: '옵션을 선택해주세요',
        message: '최소 하나 이상의 옵션을 선택해야 합니다.',
      })
      return
    }

    const selectedOptionIds = Array.from(selectedOptions.values())

    updateMediaMutation.mutate({
      campaignId: campaignId,
      data: {
        media_updates: [
          {
            media_id: mediaInfo.media_id,
            options: selectedOptionIds,
            period_value: duration,
          },
        ],
      },
    })
  }

  // 현재 선택된 옵션들의 총 가격 계산
  const totalPrice = Array.from(selectedOptions.values()).reduce((sum, optionId) => {
    const option = options.find((o) => o.option_id === optionId)
    if (!option) return sum

    // origin_period_value가 있으면 비율 계산, 없으면 price를 그대로 사용
    const unitPrice = option.origin_period_value
      ? option.price / option.origin_period_value
      : option.price

    return sum + unitPrice * duration
  }, 0)

  if (!open) return null

  return (
    <>
      {/* 배경 딤 처리 */}
      <div className="fixed inset-0 z-[60] bg-black/60" onClick={handleClose} />

      {/* 모달 */}
      <div
        className="fixed top-1/2 left-1/2 z-[300] w-[90%] max-w-[500px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="relative flex h-[60px] items-center justify-center border-b border-gray-100 px-4">
          <h2 className="text-[16px] font-semibold text-gray-900">매체 수정</h2>
          <button
            onClick={handleClose}
            className="absolute left-4 rounded-full p-2 transition-colors hover:bg-gray-100"
            aria-label="닫기"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        </div>

        {/* 매체 정보 */}
        <div className="border-b border-gray-100 px-6 py-4">
          <p className="text-sm font-medium text-gray-900">{mediaInfo.name}</p>
          <div className="mt-2">
            <p className="text-xs text-gray-600">현재 설정:</p>
            {mediaInfo.options.map((option, idx) => (
              <div key={idx} className="mt-1">
                <p className="text-xs text-gray-500">
                  {option.description || '옵션'} • ₩
                  {(option.price / option.origin_period_value).toLocaleString()} /{' '}
                  {option.period_value}
                  {option.period_type === '개월' ? '개월' : '주'}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 기간 선택 */}
        <div className="border-b border-gray-100 px-6 py-4">
          <h3 className="mb-3 text-sm font-medium text-gray-900">
            광고 진행 기간
            {minDuration > 1 && (
              <span className="ml-1 text-xs text-gray-500">
                (최소 {minDuration}
                {mediaInfo.options[0]?.period_type || '개월'})
              </span>
            )}
          </h3>
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => handleDurationChange(duration - 1)}
              disabled={duration <= minDuration}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Minus className="h-4 w-4" />
            </button>

            <div className="flex min-w-[100px] items-center justify-center rounded-lg border border-gray-200 bg-white px-6 py-2">
              <span className="text-lg font-medium text-gray-900">
                {duration}
                {mediaInfo.options[0]?.period_type || '개월'}
              </span>
            </div>

            <button
              onClick={() => handleDurationChange(duration + 1)}
              disabled={duration >= 12}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 옵션 선택 */}
        <div className="max-h-[400px] overflow-y-auto px-6 py-4">
          <h3 className="mb-3 text-sm font-medium text-gray-900">옵션 선택</h3>
          {isLoadingOptions ? (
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
                const isSelected = option.bus_stop_info?.code
                  ? selectedOptions.has(option.option_id)
                  : selectedOptions.get(0) === option.option_id
                return (
                  <button
                    key={option.option_id}
                    onClick={() => handleOptionSelect(option)}
                    className={`w-full rounded-xl border-2 p-4 text-left transition-all ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50'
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
                            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600">
                              <div className="h-2 w-2 rounded-full bg-white" />
                            </div>
                          )}
                        </div>
                        <div className="mt-1 space-y-1">
                          <p className="text-xs text-gray-600">
                            1일 {option.transmission_per_day.toLocaleString()}회 노출
                          </p>
                          {option.bus_stop_info && (
                            <p className="text-xs text-gray-500">
                              {option.bus_stop_info.name} ({option.bus_stop_info.code})
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-sm font-semibold text-gray-900">
                        {option.origin_period_value
                          ? (option.price / option.origin_period_value).toLocaleString()
                          : option.price.toLocaleString()}
                        원 / 1{option.period_type === '개월' ? '개월' : '주'}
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
          {selectedOptions.size > 0 && (
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm text-gray-600">총 광고 비용</span>
              <span className="text-lg font-semibold text-gray-900">
                {totalPrice.toLocaleString()}원 ({duration}
                {mediaInfo.options[0]?.period_type || '개월'})
              </span>
            </div>
          )}
          <div className="flex gap-3">
            <button
              onClick={handleClose}
              className="flex-1 rounded-full border border-gray-300 bg-white py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              취소
            </button>
            <button
              onClick={handleConfirm}
              disabled={selectedOptions.size === 0 || updateMediaMutation.isPending}
              className="flex-1 rounded-full bg-blue-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {updateMediaMutation.isPending ? '수정 중...' : '저장하기'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
