'use client'

import { useState, useEffect } from 'react'
import type { AICampaignReport, Media } from '@/types/entities'
import { calculateUnitPrice } from '@/lib/utils/price'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import {
  useV1CampaignsRegisterCreateMutation,
  useV1CampaignsCancelCreateMutation,
} from '@/generated/swagger/CampaignCampaign/CampaignCampaign.query'
import { useV1CampaignsPartialUpdateMutation } from '@/generated/swagger/CampaignsUpdate/CampaignsUpdate.query'
import { ConfirmModal, AlertModal } from '@/components/ui/modal-v2'
import { useModal } from '@/components/ui/modal-v2/hooks/use-modal'

interface FloatingActionBarProps {
  report: AICampaignReport
  isRegularCampaign?: boolean // 일반 캠페인 여부
  mediaData: Media[] // 실제 미디어 데이터 (필수)
  changedOptions?: Record<string, { optionIds: number[]; options: any[] }> // 변경된 옵션 정보
  campaignBudget?: number | null // 캠페인 예산 (API response의 budget 값)
}

export function FloatingActionBar({
  report,
  isRegularCampaign = false,
  mediaData,
  changedOptions = {},
  campaignBudget,
}: FloatingActionBarProps) {
  const { mediaQuantities, isEditMode, deletedMediaIds, saveChanges } = useAICampaignReportStore()
  const [totalAmount, setTotalAmount] = useState(0)
  const [mediaList, setMediaList] = useState<Media[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [hasActiveMedia, setHasActiveMedia] = useState(false) // 활성 매체 유무 상태

  // Modal hook
  const confirmModal = useModal()
  const errorModal = useModal()
  const inquiryModal = useModal() // 문의 정보 입력 모달
  const cancelModal = useModal() // 문의 취소 확인 모달
  const [errorMessage, setErrorMessage] = useState('')

  // 문의 정보 상태
  const [inquiryData, setInquiryData] = useState<{
    budget: string
    hopeStartDate: string
  }>({
    budget: '',
    hopeStartDate: '',
  })

  // campaignBudget이 변경될 때 inquiryData 업데이트
  useEffect(() => {
    if (campaignBudget !== undefined && campaignBudget !== null && campaignBudget > 0) {
      setInquiryData((prev) => ({
        ...prev,
        budget: campaignBudget.toString(),
      }))
    }
  }, [campaignBudget])

  // API mutations
  const updateMutation = useV1CampaignsPartialUpdateMutation({})

  const registerMutation = useV1CampaignsRegisterCreateMutation({
    options: {
      onSuccess: () => {
        saveChanges() // 성공 시 변경사항 저장 및 상태 초기화
        confirmModal.open()
      },
      onError: (error) => {
        // API 에러 메시지 처리
        let message = '문의 접수에 실패했습니다.'
        if (error.response?.data) {
          const errorData = error.response.data as any
          if (errorData.detail) {
            message = errorData.detail
          } else if (errorData.message) {
            message = errorData.message
          }
        }
        setErrorMessage(message)
        errorModal.open()
      },
    },
  })

  const cancelMutation = useV1CampaignsCancelCreateMutation({
    options: {
      onSuccess: () => {
        window.location.reload() // 페이지 새로고침으로 상태 업데이트
      },
      onError: (error) => {
        let message = '문의 취소에 실패했습니다.'
        if (error.response?.data) {
          const errorData = error.response.data as any
          if (errorData.detail) {
            message = errorData.detail
          } else if (errorData.message) {
            message = errorData.message
          }
        }
        setErrorMessage(message)
        errorModal.open()
      },
    },
  })

  useEffect(() => {
    fetchMediaData()
  }, [mediaData])

  useEffect(() => {
    calculateTotal()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaQuantities, mediaList, deletedMediaIds, changedOptions])

  const fetchMediaData = async () => {
    // 전달받은 실제 미디어 데이터 사용
    setMediaList(mediaData)
  }

  const calculateTotal = () => {
    let total = 0
    let activeMediaCount = 0

    report.recommendedMedia.forEach((rec) => {
      // 삭제된 매체 제외
      if (deletedMediaIds.has(rec.mediaId)) return

      const media = mediaList.find((m) => m.id === rec.mediaId)
      if (media) {
        activeMediaCount++
        // 수량은 항상 1 (매체 개수)
        const quantity = 1

        // 기간 값: 편집모드 중에는 mediaQuantities 사용, 저장 후에는 API의 periodValue 사용
        const userPeriodValue = mediaQuantities[rec.mediaId] || media.periodValue || 1
        const originPeriodValue = media.originPeriodValue || 1

        // 변경된 옵션이 있으면 해당 가격 사용
        const changedOption = changedOptions[rec.mediaId]
        let price = media.price

        if (changedOption && changedOption.options.length > 0) {
          // 변경된 옵션: 원래 기간으로 단위가격 계산 후, 사용자 설정 기간 적용
          const optionTotalPrice = changedOption.options.reduce((sum, opt) => sum + opt.price, 0)
          const unitPrice = calculateUnitPrice(optionTotalPrice, originPeriodValue)
          price = unitPrice * userPeriodValue
        } else {
          // 기본 가격: 원래 기간으로 단위가격 계산 후, 사용자 설정 기간 적용
          const unitPrice = calculateUnitPrice(price, originPeriodValue)
          price = unitPrice * userPeriodValue
        }

        total += price * quantity
      }
    })

    setTotalAmount(total)
    setHasActiveMedia(activeMediaCount > 0)
  }

  const formatTotalAmount = (amount: number) => {
    return `${amount.toLocaleString()}원`
  }

  const handleInquiry = () => {
    // 문의 정보 입력 모달 표시
    inquiryModal.open()
  }

  const handleInquirySubmit = async () => {
    try {
      setIsSubmitting(true)

      // 1. 먼저 예산과 희망 시작일 업데이트
      const budgetNumber = parseInt(inquiryData.budget.replace(/,/g, ''))
      if (budgetNumber > 0 || inquiryData.hopeStartDate) {
        await updateMutation.mutateAsync({
          campaignId: parseInt(report.id),
          data: {
            budget: budgetNumber > 0 ? budgetNumber : undefined,
            hope_start_date: inquiryData.hopeStartDate || undefined,
          },
        })
      }

      // 2. 캠페인 문의 등록 API 호출
      await registerMutation.mutateAsync({
        data: {
          campaign_id: parseInt(report.id),
        },
      })

      inquiryModal.close()
    } catch (error) {
      // 에러는 mutation의 onError에서 처리됨
      console.error('Failed to submit inquiry:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfirmClose = () => {
    confirmModal.close()
    window.location.href = '/campaigns'
  }

  const handleCancelInquiry = () => {
    cancelModal.open()
  }

  const handleCancelConfirm = async () => {
    try {
      setIsSubmitting(true)
      await cancelMutation.mutateAsync({
        campaignId: parseInt(report.id),
      })
      cancelModal.close()
    } catch (error) {
      console.error('Failed to cancel inquiry:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <div className="fixed right-0 bottom-0 left-0 z-[40] sm:right-6 sm:bottom-6 sm:left-auto md:right-10 md:bottom-10 lg:right-16 lg:bottom-16 xl:right-20 xl:bottom-20">
        <div className="flex h-auto w-full min-w-[280px] flex-col items-center justify-between rounded-none bg-white px-3 py-2 pr-2 shadow-[0_0_1px_0_rgba(0,0,0,0.02),0_6px_8px_0_rgba(0,0,0,0.10),0_16px_56px_0_rgba(0,0,0,0.20)] sm:h-14 sm:w-auto sm:min-w-[320px] sm:flex-row sm:rounded-[100px] sm:px-4 md:h-16 md:min-w-[380px] lg:min-w-[440px] lg:px-5">
          <div className="mb-1.5 flex h-10 flex-col justify-center sm:mb-0 sm:h-11 md:h-12">
            <div className="text-sm leading-tight font-semibold tracking-tight text-neutral-700 sm:text-base sm:tracking-[-0.3px] md:text-lg md:tracking-[-0.45px]">
              {formatTotalAmount(totalAmount)}
            </div>
            <div className="text-[10px] leading-tight font-light tracking-[-0.2px] text-neutral-500 sm:text-[11px] sm:tracking-[-0.3px] md:text-xs">
              부가세 별도
            </div>
          </div>

          <button
            onClick={report.status === 'inquiring' ? handleCancelInquiry : handleInquiry}
            disabled={
              isSubmitting ||
              (report.status !== 'planning' && report.status !== 'inquiring') ||
              isEditMode ||
              !hasActiveMedia
            }
            className={`h-8 w-full rounded-full px-3 py-1.5 text-xs leading-snug font-semibold tracking-tight transition-colors sm:h-10 sm:w-[180px] sm:px-4 sm:py-2 sm:text-sm sm:tracking-[-0.2px] md:h-11 md:w-[200px] md:py-2.5 md:text-[15px] md:tracking-[-0.3px] lg:h-12 lg:w-[212px] lg:py-3 lg:text-base lg:tracking-[-0.4px] ${
              (report.status === 'planning' || report.status === 'inquiring') &&
              !isEditMode &&
              hasActiveMedia
                ? 'bg-brand-primary hover:bg-brand-primary-light cursor-pointer text-white'
                : 'cursor-not-allowed bg-neutral-100 text-neutral-400'
            } disabled:opacity-50`}
          >
            {isSubmitting
              ? '처리 중...'
              : !hasActiveMedia
                ? '매체를 추가해주세요'
                : isEditMode
                  ? '예약 문의하기'
                  : report.status === 'planning'
                    ? '예약 문의하기'
                    : report.status === 'inquiring'
                      ? '문의 취소'
                      : report.status === 'active'
                        ? '진행 중'
                        : report.status === 'completed'
                          ? '종료'
                          : '종료'}
          </button>
        </div>
      </div>

      {/* 예약 문의 확인 모달 */}
      <AlertModal
        open={confirmModal.isOpen}
        onClose={confirmModal.close}
        title="예약 문의가 접수되었습니다."
        message="영업일 기준 24시간 이내에 연락 드리겠습니다."
        onConfirm={handleConfirmClose}
      />

      {/* 에러 모달 */}
      <AlertModal
        open={errorModal.isOpen}
        onClose={errorModal.close}
        title="문의 접수 실패"
        message={errorMessage}
        onConfirm={errorModal.close}
      />

      {/* 문의 취소 확인 모달 */}
      <ConfirmModal
        open={cancelModal.isOpen}
        onClose={cancelModal.close}
        title="문의 취소"
        message="정말 문의를 취소하시겠습니까?"
        confirmText="취소하기"
        cancelText="돌아가기"
        onConfirm={handleCancelConfirm}
        onCancel={cancelModal.close}
      />

      {/* 문의 정보 입력 모달 */}
      {inquiryModal.isOpen && (
        <>
          <div className="fixed inset-0 z-[60] bg-black/60" onClick={inquiryModal.close} />
          <div
            className="fixed top-1/2 left-1/2 z-[61] w-[90%] max-w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-6 text-xl font-semibold">예약 문의하기</h2>

            <div className="space-y-4">
              {/* 예산 입력 */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  예산 {!campaignBudget && <span className="text-red-500">*</span>}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={
                      inquiryData.budget && inquiryData.budget !== '0'
                        ? parseInt(inquiryData.budget).toLocaleString()
                        : ''
                    }
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^0-9]/g, '')
                      setInquiryData((prev) => ({ ...prev, budget: value }))
                    }}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 pr-12 focus:border-gray-500 focus:outline-none"
                    placeholder="예산을 입력하세요"
                  />
                  <span className="absolute top-1/2 right-4 -translate-y-1/2 text-gray-500">
                    원
                  </span>
                </div>
              </div>

              {/* 희망 시작일 입력 */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">희망 시작일</label>
                <input
                  type="date"
                  value={inquiryData.hopeStartDate}
                  onChange={(e) =>
                    setInquiryData((prev) => ({ ...prev, hopeStartDate: e.target.value }))
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-gray-500 focus:outline-none"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
            </div>

            {/* 버튼 영역 */}
            <div className="mt-6 flex gap-3">
              <button
                onClick={inquiryModal.close}
                className="flex-1 rounded-full bg-gray-100 py-3 font-medium text-gray-700 transition-colors hover:bg-gray-200"
                disabled={isSubmitting}
              >
                취소
              </button>
              <button
                onClick={handleInquirySubmit}
                disabled={isSubmitting || (!campaignBudget && !inquiryData.budget)}
                className="bg-brand-primary hover:bg-brand-primary-light flex-1 rounded-full py-3 font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? '처리 중...' : '문의하기'}
              </button>
            </div>
          </div>
        </>
      )}
    </>
  )
}
