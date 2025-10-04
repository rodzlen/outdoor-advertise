'use client'

import React, { useState } from 'react'
import { Modal } from '../../core/modal'
import { Button } from '@/components/ui/button'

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
    setCampaignName('') // Reset after confirmation
  }

  const handleClose = () => {
    setCampaignName('') // Reset on close
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="md"
      position="center"
    >
      <Modal.Header showCloseButton={false}>
        캠페인 만들기
      </Modal.Header>

      <Modal.Body className="px-6 pb-6">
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
      </Modal.Body>

      <Modal.Footer variant="centered" className="pb-6">
        <Button
          onClick={handleClose}
          variant="ghost"
          className="w-[120px] h-12 bg-[#F7F7FB] text-[#555555] text-[16px] font-medium rounded-full hover:bg-gray-200"
        >
          취소
        </Button>
        <Button
          onClick={handleSubmit}
          className="w-[120px] h-12 bg-[#222222] text-white text-[16px] font-medium rounded-full hover:bg-black"
        >
          새로 만들기
        </Button>
      </Modal.Footer>
    </Modal>
  )
}