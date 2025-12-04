'use client'

import { useState, useEffect } from 'react'
import { Search, ArrowLeft, Plus, Minus } from 'lucide-react'
import { useV1AdminsMediasListQuery } from '@/generated/swagger/AdminsMedia/AdminsMedia.query'
import { useV1AdminsCampaignsMediaCreateMutation } from '@/generated/swagger/AdminsCampaign/AdminsCampaign.query'
import { useV1AdminsMediasOptionsListQuery } from '@/generated/swagger/AdminsMediaOptions/AdminsMediaOptions.query'
import { useNotification } from '@/app/(admin)/admin/_components/notification'
import type { MediaListType, PeriodTypeEnumType } from '@/generated/swagger/@types/data-contracts'

interface Option {
  option_id: number
  price: number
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

interface AddMediaModalProps {
  open: boolean
  onClose: () => void
  campaignId: number
  onSuccess: () => void
}

export function AddMediaModal({ open, onClose, campaignId, onSuccess }: AddMediaModalProps) {
  const { addNotification } = useNotification()

  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('')
  const [selectedMedia, setSelectedMedia] = useState<MediaListType | null>(null)
  const [selectedOptions, setSelectedOptions] = useState<Map<number, number>>(new Map())
  const [duration, setDuration] = useState(1) // 광고 진행 기간 (개월)

  // 디바운싱: 500ms 후에 검색어 업데이트
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchTerm])

  // 매체 목록 조회 (디바운싱된 검색어 사용)
  const { data: mediaData, isLoading: isLoadingMedia } = useV1AdminsMediasListQuery({
    variables: {
      query: {
        name: debouncedSearchTerm || undefined,
        page: 1,
        size: 50,
      },
    },
    options: {
      enabled: open && !selectedMedia,
    },
  })

  // 선택된 매체의 옵션 목록 조회
  const { data: optionsData, isLoading: isLoadingOptions } = useV1AdminsMediasOptionsListQuery({
    variables: {
      mediaId: selectedMedia?.media_id || 0,
    },
    options: {
      enabled: !!selectedMedia,
    },
  })

  // 매체 추가 뮤테이션
  const addMediaMutation = useV1AdminsCampaignsMediaCreateMutation({
    options: {
      onSuccess: () => {
        onSuccess()
        handleClose()
      },
      onError: (error: any) => {
        console.error('Failed to add media:', error)

        let message = '매체 추가에 실패했습니다. 다시 시도해주세요.'

        // 백엔드 에러 메시지 파싱
        const errorData = error.response?.data

        // error 필드가 문자열로 오는 경우 처리
        if (errorData?.error && typeof errorData.error === 'string') {
          if (errorData.error.includes('이미 이 캠페인에 추가되어 있습니다')) {
            message = '이미 추가된 매체입니다. 다른 매체를 선택해주세요.'
          }
        }

        // 사용자에게 알림 표시
        addNotification({
          type: 'error',
          title: '매체 추가 실패',
          message: message,
        })
      },
    },
  })

  const handleClose = () => {
    setSearchTerm('')
    setDebouncedSearchTerm('')
    setSelectedMedia(null)
    setSelectedOptions(new Map())
    setDuration(1)
    onClose()
  }

  const handleMediaSelect = (media: MediaListType) => {
    setSelectedMedia(media)
    setSelectedOptions(new Map())
    setDuration(media.period_value || 1) // 최소 계약 기간으로 초기화
  }

  const handleBackToMediaList = () => {
    setSelectedMedia(null)
    setSelectedOptions(new Map())
    setDuration(1)
  }

  const handleOptionSelect = (option: Option) => {
    const newMap = new Map(selectedOptions)

    if (option.bus_stop_info?.code) {
      // 버스 정류장 매체: 정류장별 선택
      const busStopCode = option.bus_stop_info.code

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

  const handleDurationChange = (newDuration: number) => {
    const minDuration = selectedMedia?.period_value || 1
    const maxDuration = selectedMedia?.period_type === '주' ? 52 : 12
    if (newDuration >= minDuration && newDuration <= maxDuration) {
      setDuration(newDuration)
    }
  }

  const handleConfirm = () => {
    if (!selectedMedia || selectedOptions.size === 0) return

    const selectedOptionIds = Array.from(selectedOptions.values())
    const selectedOption = options.find((opt) => opt.option_id === selectedOptionIds[0])

    if (!selectedOption) return

    addMediaMutation.mutate({
      campaignId: campaignId,
      data: {
        media_id: selectedMedia.media_id,
        options: selectedOptionIds,
        period_value: duration, // 사용자가 선택한 기간
        period_type: (selectedOption?.period_type || '개월') as PeriodTypeEnumType,
      },
    })
  }

  const mediaList: MediaListType[] = mediaData?.results || []
  const options: Option[] = (optionsData?.results as unknown as Option[]) || []

  const totalPrice = Array.from(selectedOptions.values()).reduce((sum, optionId) => {
    const option = options.find((o) => o.option_id === optionId)
    if (!option) return sum
    
    // 옵션에 period_value가 없으므로 selectedMedia의 값을 사용
    const periodValue = selectedMedia?.period_value || 1
    const unitPrice = option.price / periodValue // 단위 기간당 가격
    return sum + unitPrice * duration // 단위 가격 × 선택한 기간
  }, 0)

  if (!open) return null

  return (
    <>
      {/* 배경 딤 처리 */}
      <div className="fixed inset-0 z-[60] bg-black/60" onClick={handleClose} />

      {/* 모달 */}
      <div
        className="fixed top-1/2 left-1/2 z-[200] w-[90%] max-w-[500px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="relative flex h-[60px] items-center justify-center border-b border-gray-100 px-4">
          <h2 className="text-[16px] font-semibold text-gray-900">
            {selectedMedia ? selectedMedia.name : '매체 추가'}
          </h2>
          <button
            onClick={selectedMedia ? handleBackToMediaList : handleClose}
            className="absolute left-4 rounded-full p-2 transition-colors hover:bg-gray-100"
            aria-label={selectedMedia ? '뒤로가기' : '닫기'}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        </div>

        {/* 매체 목록 단계 */}
        {!selectedMedia && (
          <>
            {/* 검색 */}
            <div className="border-b border-gray-100 px-6 py-4">
              <div className="relative">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="매체명을 검색하세요"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 py-2 pr-4 pl-10 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* 매체 목록 */}
            <div className="max-h-[400px] overflow-y-auto">
              {isLoadingMedia ? (
                <div className="flex items-center justify-center py-8">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-gray-900" />
                </div>
              ) : mediaList.length === 0 ? (
                <div className="py-8 text-center text-sm text-gray-500">
                  {searchTerm ? '검색 결과가 없습니다.' : '매체가 없습니다.'}
                </div>
              ) : (
                <div className="space-y-2 p-4">
                  {mediaList.map((media) => (
                    <button
                      key={media.media_id}
                      onClick={() => handleMediaSelect(media)}
                      className="w-full rounded-lg border border-gray-200 p-4 text-left transition-all hover:border-blue-300 hover:bg-blue-50"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{media.name}</p>
                        <p className="text-sm text-gray-500">
                          {media.location
                            ? [media.location.city, media.location.district, media.location.town]
                                .filter(Boolean)
                                .join(' ') || '위치 정보 없음'
                            : '위치 정보 없음'}{' '}
                          • {media.media_category}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-gray-900">
                          {(media.min_price / 10000).toLocaleString()}만원부터 /{' '}
                          {media.period_value}{media.period_type || '개월'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 하단 버튼 */}
            <div className="border-t border-gray-100 px-6 py-4">
              <button
                onClick={handleClose}
                className="w-full rounded-full border border-gray-300 bg-white py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                취소
              </button>
            </div>
          </>
        )}

        {/* 옵션 선택 단계 */}
        {selectedMedia && (
          <>
            {/* 옵션 리스트 */}
            <div className="max-h-[400px] overflow-y-auto px-6 py-4">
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
                    const isSelected =
                      selectedOptions.get(option.bus_stop_info?.code || 0) === option.option_id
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
                            {selectedMedia?.period_value 
                              ? `${((option.price / selectedMedia.period_value) / 10000).toLocaleString()}만원 / 1${selectedMedia.period_type || ''}`
                              : `${(option.price / 10000).toLocaleString()}만원`
                            }
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* 기간 선택 */}
            {selectedOptions.size > 0 && (
              <div className="border-t border-gray-100 px-6 py-4">
                <div className="mb-4">
                  <p className="mb-3 text-sm font-medium text-gray-900">광고 진행 기간</p>
                  <div className="flex items-center justify-center gap-4">
                    <button
                      onClick={() => handleDurationChange(duration - 1)}
                      disabled={duration <= (selectedMedia?.period_value || 1)}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Minus className="h-4 w-4" />
                    </button>

                    <div className="flex min-w-[100px] items-center justify-center rounded-lg border border-gray-200 bg-white px-6 py-2">
                      <span className="text-lg font-medium text-gray-900">
                        {duration}
                        {options[0]?.period_type || selectedMedia?.period_type || '개월'}
                      </span>
                    </div>

                    <button
                      onClick={() => handleDurationChange(duration + 1)}
                      disabled={duration >= (selectedMedia?.period_type === '주' ? 52 : 12)}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 하단: 총 금액 & 버튼 */}
            <div className="border-t border-gray-100 px-6 py-4">
              {selectedOptions.size > 0 && (
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm text-gray-600">총 광고 비용</span>
                  <span className="text-lg font-semibold text-gray-900">
                    {(totalPrice / 10000).toLocaleString()}만원 ({duration}
                    {options[0]?.period_type || selectedMedia?.period_type || '개월'})
                  </span>
                </div>
              )}
              <div className="flex gap-3">
                <button
                  onClick={handleBackToMediaList}
                  className="flex-1 rounded-full border border-gray-300 bg-white py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  이전
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={selectedOptions.size === 0 || addMediaMutation.isPending}
                  className="flex-1 rounded-full bg-blue-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {addMediaMutation.isPending ? '추가 중...' : '추가하기'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  )
}
