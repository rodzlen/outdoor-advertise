'use client'

import { useState, useEffect } from 'react'
import type { AICampaignReport, Media } from '@/lib/server/mockDb'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import { aiCampaignReportService } from '@/lib/api/services/ai-campaign-report-service'

interface FloatingActionBarProps {
  report: AICampaignReport
}

export function FloatingActionBar({ report }: FloatingActionBarProps) {
  const { mediaQuantities, isEditMode, deletedMediaIds } = useAICampaignReportStore()
  const [totalAmount, setTotalAmount] = useState(0)
  const [mediaList, setMediaList] = useState<Media[]>([])
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    fetchMediaData()
  }, [])

  useEffect(() => {
    calculateTotal()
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
      await aiCampaignReportService.submitInquiry(report.id)
      setShowConfirmModal(true)
    } catch (error) {
      console.error('Failed to submit inquiry:', error)
      alert('문의 접수에 실패했습니다.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfirmClose = () => {
    setShowConfirmModal(false)
    window.location.href = '/campaigns'
  }

  return (
    <>
      <div className="fixed bottom-4 sm:bottom-10 md:bottom-16 lg:bottom-20 right-4 sm:right-10 md:right-16 lg:right-20 z-50">
        <div
          className="bg-white rounded-[100px] px-4 sm:px-5 pr-2 py-2 flex flex-col sm:flex-row items-center justify-between min-w-[280px] sm:min-w-[312px] w-full sm:w-[421px] h-auto sm:h-16"
          style={{
            boxShadow: '0px 0px 1px 0px rgba(0,0,0,0.02), 0px 6px 8px 0px rgba(0,0,0,0.1), 0px 16px 56px 0px rgba(0,0,0,0.2)',
          }}
        >
          <div className="flex flex-col h-12 justify-center mb-2 sm:mb-0">
            <div className="text-[16px] sm:text-[18px] font-semibold text-[#222222] leading-[1.4] tracking-[-0.45px]">
              {formatTotalAmount(totalAmount)}
            </div>
            <div className="text-[11px] sm:text-[12px] font-light text-[#767676] leading-[1.5] tracking-[-0.3px]">
              부가세 별도
            </div>
          </div>

          <button
            onClick={handleInquiry}
            disabled={isSubmitting || report.status !== 'planning' || isEditMode}
            className={`px-3 sm:px-4 py-2 sm:py-3 h-10 sm:h-12 rounded-[100px] font-semibold text-[14px] sm:text-[16px] tracking-[-0.4px] leading-[1.5] w-full sm:w-[212px] transition-colors ${
              report.status === 'planning' && !isEditMode
                ? 'bg-[#6040B0] text-white hover:bg-[#4F3599]'
                : 'bg-[#F1F1F5] text-[#999999] cursor-not-allowed'
            } disabled:opacity-50`}
          >
            {isSubmitting ? '처리 중...' :
             isEditMode ? '예약 문의하기' :
             report.status === 'planning' ? '예약 문의하기' :
             report.status === 'inquiring' ? '문의 중' :
             report.status === 'active' ? '진행 중' : '종료'}
          </button>
        </div>
      </div>

      {/* 확인 모달 */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white rounded-lg p-6 max-w-sm">
            <div className="relative">
              <div className="absolute -left-8 -top-2 w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-semibold">
                ⑪
              </div>
              <h3 className="text-lg font-semibold mb-2">예약 문의가 접수되었습니다</h3>
            </div>
            <p className="text-gray-600 mb-4">
              담당자가 곧 연락드릴 예정입니다.
            </p>
            <button
              onClick={handleConfirmClose}
              className="w-full py-2 bg-[#6040B0] text-white rounded-lg font-medium hover:bg-[#4F3599]"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </>
  )
}