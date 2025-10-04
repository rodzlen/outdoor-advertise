'use client'

import { useState, useEffect } from 'react'
import type { AICampaignReport, Media } from '@/lib/server/mockDb'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import { aiCampaignReportService } from '@/lib/api/services/ai-campaign-report-service'
import { campaignService } from '@/lib/api/services/campaign-service'
import { ModalVariants } from '@/components/ui/modal/modal-variants'
import { useModal } from '@/components/ui/modal/use-modal'

interface FloatingActionBarProps {
  report: AICampaignReport
  isRegularCampaign?: boolean // 일반 캠페인 여부
}

export function FloatingActionBar({ report, isRegularCampaign = false }: FloatingActionBarProps) {
  const { mediaQuantities, isEditMode, deletedMediaIds } = useAICampaignReportStore()
  const [totalAmount, setTotalAmount] = useState(0)
  const [mediaList, setMediaList] = useState<Media[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Modal hook
  const confirmModal = useModal()

  useEffect(() => {
    fetchMediaData()
  }, [])

  useEffect(() => {
    calculateTotal()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaQuantities, mediaList, deletedMediaIds])

  const fetchMediaData = async () => {
    try {
      const response = await fetch('/api/media')
      const data = await response.json()
      setMediaList(data.data || [])
    } catch (error) {
      console.error('Failed to fetch media:', error)
    }
  }

  const calculateTotal = () => {
    let total = 0
    report.recommendedMedia.forEach((rec) => {
      // 삭제된 매체 제외
      if (deletedMediaIds.has(rec.mediaId)) return

      const media = mediaList.find((m) => m.id === rec.mediaId)
      if (media) {
        const quantity = mediaQuantities[rec.mediaId] || rec.quantity
        total += media.price * quantity
      }
    })
    setTotalAmount(total)
  }

  const formatTotalAmount = (amount: number) => {
    if (amount >= 100000000) {
      const eok = Math.floor(amount / 100000000)
      const cheon = Math.floor((amount % 100000000) / 10000000)
      if (cheon > 0) {
        return `${eok}억 ${cheon}천만원`
      }
      return `${eok}억원`
    } else if (amount >= 10000000) {
      const cheon = Math.floor(amount / 10000000)
      const baek = Math.floor((amount % 10000000) / 1000000)
      if (baek > 0) {
        return `${cheon}천 ${baek}백만원`
      }
      return `${cheon}천만원`
    } else if (amount >= 1000000) {
      const baek = Math.floor(amount / 1000000)
      const man = Math.floor((amount % 1000000) / 10000)
      if (man > 0) {
        return `${baek}백 ${man}만원`
      }
      return `${baek}백만원`
    } else if (amount >= 10000) {
      return `${Math.floor(amount / 10000)}만원`
    } else {
      return `${amount.toLocaleString()}원`
    }
  }

  const handleInquiry = async () => {
    try {
      setIsSubmitting(true)

      // 일반 캠페인과 AI Report 구분
      if (isRegularCampaign) {
        await campaignService.submitInquiry(report.id)
      } else {
        await aiCampaignReportService.submitInquiry(report.id)
      }

      confirmModal.open()
    } catch (error) {
      console.error('Failed to submit inquiry:', error)
      alert('문의 접수에 실패했습니다.')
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
      <div className="fixed bottom-0 sm:bottom-6 md:bottom-10 lg:bottom-16 xl:bottom-20 right-0 sm:right-6 md:right-10 lg:right-16 xl:right-20 z-50 left-0 sm:left-auto">
        <div
          className="bg-white rounded-none sm:rounded-full px-3 sm:px-4 lg:px-5 pr-2 py-2 flex flex-col sm:flex-row items-center justify-between min-w-[280px] sm:min-w-[320px] md:min-w-[380px] lg:min-w-[440px] w-full sm:w-auto h-auto sm:h-14 md:h-16"
          style={{
            boxShadow: '0px 0px 1px 0px rgba(0,0,0,0.02), 0px 6px 8px 0px rgba(0,0,0,0.1), 0px 16px 56px 0px rgba(0,0,0,0.2)',
          }}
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
            disabled={isSubmitting || report.status !== 'planning' || isEditMode}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 md:py-2.5 lg:py-3 h-8 sm:h-10 md:h-11 lg:h-12 rounded-full font-semibold text-xs sm:text-sm md:text-[15px] lg:text-base tracking-tight sm:tracking-[-0.2px] md:tracking-[-0.3px] lg:tracking-[-0.4px] leading-snug w-full sm:w-[180px] md:w-[200px] lg:w-[212px] transition-colors ${
              report.status === 'planning' && !isEditMode
                ? 'bg-brand-primary text-white hover:bg-brand-primary-light'
                : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
            } disabled:opacity-50`}
          >
            {isSubmitting ? '처리 중...' :
             isEditMode ? '예약 문의하기' :
             report.status === 'planning' ? '예약 문의하기' :
             report.status === 'inquiring' ? '문의 중' :
             report.status === 'active' ? '진행 중' :
             report.status === 'completed' ? '종료' : '종료'}
          </button>
        </div>
      </div>

      {/* 예약 문의 확인 모달 */}
      <ModalVariants.Alert
        open={confirmModal.isOpen}
        onClose={confirmModal.close}
        title="예약 문의가 접수되었습니다"
        message="담당자가 곧 연락드릴 예정입니다."
        onConfirm={handleConfirmClose}
      />
    </>
  )
}