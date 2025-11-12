'use client'

import { useState, useEffect } from 'react'
import type { AICampaignReport, Media } from '@/types/entities'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import { useV1CampaignsRegisterCreateMutation } from '@/generated/swagger/CampaignCampaign/CampaignCampaign.query'
import { ConfirmModal, AlertModal } from '@/components/ui/modal-v2'
import { useModal } from '@/components/ui/modal-v2/hooks/use-modal'

interface FloatingActionBarProps {
  report: AICampaignReport
  isRegularCampaign?: boolean // 일반 캠페인 여부
  mediaData: Media[] // 실제 미디어 데이터 (필수)
  changedOptions?: Record<string, { optionIds: number[], options: any[] }> // 변경된 옵션 정보
}

export function FloatingActionBar({ report, isRegularCampaign = false, mediaData, changedOptions = {} }: FloatingActionBarProps) {
  const { mediaQuantities, isEditMode, deletedMediaIds, saveChanges } = useAICampaignReportStore()
  const [totalAmount, setTotalAmount] = useState(0)
  const [mediaList, setMediaList] = useState<Media[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [hasActiveMedia, setHasActiveMedia] = useState(false) // 활성 매체 유무 상태

  // Modal hook
  const confirmModal = useModal()
  const errorModal = useModal()
  const [errorMessage, setErrorMessage] = useState('')

  // API mutation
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
        // 현재 수량 사용 (편집 중에도 실시간 반영)
        const quantity = mediaQuantities[rec.mediaId] || rec.quantity
        
        // 변경된 옵션이 있으면 해당 가격 사용
        const changedOption = changedOptions[rec.mediaId]
        let price = media.price
        
        if (changedOption && changedOption.options.length > 0) {
          // 모든 선택된 옵션의 가격 합계 사용
          price = changedOption.options.reduce((sum, opt) => sum + opt.price, 0)
        }
        
        total += price * quantity
      }
    })
    
    setTotalAmount(total)
    setHasActiveMedia(activeMediaCount > 0)
  }

  const formatTotalAmount = (amount: number) => {
    if (amount >= 100000000) {
      const eok = Math.floor(amount / 100000000)
      const remainder = amount % 100000000
      const cheon = Math.floor(remainder / 10000000)
      const baek = Math.floor((remainder % 10000000) / 1000000)
      const man = Math.floor((remainder % 1000000) / 10000)
      
      const parts = [`${eok}억`]
      if (cheon > 0) parts.push(`${cheon}천`)
      if (baek > 0) parts.push(`${baek}백`)
      if (man > 0) parts.push(`${man}`)
      
      return `${parts.join(' ')}만원`
    } else if (amount >= 10000000) {
      const cheon = Math.floor(amount / 10000000)
      const remainder = amount % 10000000
      const baek = Math.floor(remainder / 1000000)
      const man = Math.floor((remainder % 1000000) / 10000)
      
      const parts = [`${cheon}천`]
      if (baek > 0) parts.push(`${baek}백`)
      if (man > 0) parts.push(`${man}`)
      
      return `${parts.join(' ')}만원`
    } else if (amount >= 1000000) {
      const baek = Math.floor(amount / 1000000)
      const man = Math.floor((amount % 1000000) / 10000)
      
      const parts = [`${baek}백`]
      if (man > 0) parts.push(`${man}`)
      
      return `${parts.join(' ')}만원`
    } else if (amount >= 10000) {
      return `${Math.floor(amount / 10000)}만원`
    } else {
      return `${amount.toLocaleString()}원`
    }
  }

  const handleInquiry = async () => {
    try {
      setIsSubmitting(true)

      // 캠페인 문의 등록 API 호출
      await registerMutation.mutateAsync({
        data: {
          campaign_id: parseInt(report.id),
        },
      })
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

  return (
    <>
      <div className="fixed bottom-0 sm:bottom-6 md:bottom-10 lg:bottom-16 xl:bottom-20 right-0 sm:right-6 md:right-10 lg:right-16 xl:right-20 z-notification left-0 sm:left-auto">
        <div
          className="bg-white rounded-none sm:rounded-[100px] px-3 sm:px-4 lg:px-5 pr-2 py-2 flex flex-col sm:flex-row items-center justify-between min-w-[280px] sm:min-w-[320px] md:min-w-[380px] lg:min-w-[440px] w-full sm:w-auto h-auto sm:h-14 md:h-16 shadow-[0_0_1px_0_rgba(0,0,0,0.02),0_6px_8px_0_rgba(0,0,0,0.10),0_16px_56px_0_rgba(0,0,0,0.20)]"
        >
          <div className="flex flex-col h-10 sm:h-11 md:h-12 justify-center mb-1.5 sm:mb-0">
            <div className="text-sm sm:text-base md:text-lg font-semibold text-neutral-700 leading-tight tracking-tight sm:tracking-[-0.3px] md:tracking-[-0.45px]">
              {formatTotalAmount(totalAmount)}
            </div>
            <div className="text-[10px] sm:text-[11px] md:text-xs font-light text-neutral-500 leading-tight tracking-[-0.2px] sm:tracking-[-0.3px]">
              부가세 별도
            </div>
          </div>

          <button
            onClick={handleInquiry}
            disabled={isSubmitting || report.status !== 'planning' || isEditMode || !hasActiveMedia}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 md:py-2.5 lg:py-3 h-8 sm:h-10 md:h-11 lg:h-12 rounded-full font-semibold text-xs sm:text-sm md:text-[15px] lg:text-base tracking-tight sm:tracking-[-0.2px] md:tracking-[-0.3px] lg:tracking-[-0.4px] leading-snug w-full sm:w-[180px] md:w-[200px] lg:w-[212px] transition-colors ${
              report.status === 'planning' && !isEditMode && hasActiveMedia
                ? 'bg-brand-primary text-white hover:bg-brand-primary-light'
                : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
            } disabled:opacity-50`}
          >
            {isSubmitting ? '처리 중...' :
             !hasActiveMedia ? '매체를 추가해주세요' :
             isEditMode ? '예약 문의하기' :
             report.status === 'planning' ? '예약 문의하기' :
             report.status === 'inquiring' ? '문의 중' :
             report.status === 'active' ? '진행 중' :
             report.status === 'completed' ? '종료' : '종료'}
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
    </>
  )
}