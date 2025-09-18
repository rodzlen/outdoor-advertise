'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface CreateCampaignModalProps {
  open: boolean
  onClose: () => void
  onConfirm: (campaignName: string) => void
}

export function CreateCampaignModal({ open, onClose, onConfirm }: CreateCampaignModalProps) {
  const [campaignName, setCampaignName] = useState('')

  const handleSubmit = () => {
    if (!campaignName.trim()) {
      alert('캠페인명을 입력해주세요.')
      return
    }
    onConfirm(campaignName)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 bg-[#111111]/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] w-full max-w-[420px] overflow-hidden">
        {/* 헤더 */}
        <div className="h-16 bg-white flex items-center justify-center relative">
          <h2 className="text-xl text-[#111111]">캠페인 만들기</h2>
        </div>

        {/* 컨텐츠 */}
        <div className="bg-white px-6 pb-6">
          <div className="bg-white rounded-full border border-[#E5E5EC] px-4 py-4">
            <input
              type="text"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              placeholder="캠페인명"
              className="w-full text-[16px] text-[#111111] placeholder:text-[#999999] outline-none bg-transparent"
              autoFocus
            />
          </div>
        </div>

        {/* 푸터 버튼 */}
        <div className="bg-white px-6 pb-6 flex gap-4 justify-center">
          <button
            onClick={onClose}
            className="w-[120px] h-12 bg-[#F7F7FB] text-[#555555] text-[16px] font-medium rounded-full hover:bg-gray-200 transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleSubmit}
            className="w-[120px] h-12 bg-[#222222] text-white text-[16px] font-medium rounded-full hover:bg-black transition-colors"
          >
            새로 만들기
          </button>
        </div>
      </div>
    </div>
  )
}