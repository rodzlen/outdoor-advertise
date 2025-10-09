'use client'

import React from 'react'
import { Modal } from '../core/modal'
import { Button } from '@/components/ui/button'
import type { AlertModalProps } from '../store/modal-types'

export const AlertModal = ({
  open,
  onClose,
  title,
  message,
  type = 'info',
  buttonText = '확인',
  onConfirm
}: AlertModalProps) => {
  const handleConfirm = async () => {
    if (onConfirm) {
      await onConfirm()
    }
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} size="md">
      <Modal.Header showCloseButton={false} className="h-16">
        <></>
      </Modal.Header>
      <Modal.Body className="flex flex-col gap-2 items-center justify-center px-2.5 py-6 text-center">
        <div className="text-[16px] font-semibold text-black leading-6 tracking-[-0.4px]">
          {title}
        </div>
        {message && (
          <div className="text-[14px] font-normal text-[#767676] leading-[1.5] tracking-[-0.35px]">
            {message}
          </div>
        )}
      </Modal.Body>
      <Modal.Footer className="py-6">
        <Button
          variant={type === 'error' ? 'destructive' : 'primary'}
          onClick={handleConfirm}
          className="w-[120px] h-12 bg-[#111111] text-white text-[16px] font-medium rounded-full hover:bg-black"
        >
          {buttonText}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}