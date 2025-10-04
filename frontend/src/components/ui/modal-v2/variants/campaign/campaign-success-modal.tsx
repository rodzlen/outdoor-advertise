'use client'

import React from 'react'
import { Modal } from '../../core/modal'
import { Button } from '@/components/ui/button'

interface CampaignSuccessModalProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  isNewCampaign?: boolean // 새 캠페인인지 기존 캠페인인지 구분
}

export function CampaignSuccessModal({
  open,
  onClose,
  onConfirm,
  isNewCampaign = false
}: CampaignSuccessModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      position="center"
    >
      <Modal.Header showCloseButton={false}>
        {isNewCampaign ? '캠페인 생성 완료' : '매체 추가 완료'}
      </Modal.Header>

      <Modal.Body className="px-10 py-6">
        <div className="text-center">
          <p className="text-[16px] font-semibold text-neutral-700 leading-[24px]">
            {isNewCampaign
              ? '새 캠페인이 생성되었습니다.'
              : '캠페인에 매체가 추가되었습니다.'}
            <br />
            바로 확인하시겠습니까?
          </p>
        </div>
      </Modal.Body>

      <Modal.Footer variant="centered" className="pb-6">
        <Button
          onClick={onClose}
          variant="ghost"
          className="w-[120px] h-12 bg-neutral-50 text-neutral-600 text-[16px] font-medium rounded-full hover:bg-gray-200"
        >
          닫기
        </Button>
        <Button
          onClick={onConfirm}
          className="w-[120px] h-12 bg-neutral-800 text-white text-[16px] font-medium rounded-full hover:bg-black"
        >
          바로가기
        </Button>
      </Modal.Footer>
    </Modal>
  )
}