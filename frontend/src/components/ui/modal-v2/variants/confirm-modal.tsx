'use client'

import React, { useState } from 'react'
import { Modal } from '../core/modal'
import { Button } from '@/components/ui/button'
import type { ConfirmModalProps } from '../store/modal-types'

export const ConfirmModal = ({
  open,
  onClose,
  title,
  message,
  confirmText = '확인',
  cancelText = '취소',
  onConfirm,
  onCancel,
  variant = 'info',
  loading = false,
}: ConfirmModalProps) => {
  const [isLoading, setIsLoading] = useState(loading)

  const handleConfirm = async () => {
    try {
      setIsLoading(true)
      await onConfirm()
      onClose()
    } catch (error) {
      console.error('Error in confirm modal:', error)
      // 에러 처리는 onConfirm 내부에서 처리하도록 함
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    onCancel?.()
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      closeOnOverlayClick={!isLoading}
      closeOnEsc={!isLoading}
    >
      <Modal.Header showCloseButton={false}>{title}</Modal.Header>
      <Modal.Body className="text-center">
        <p className="text-[16px] text-neutral-600">{message}</p>
      </Modal.Body>
      <Modal.Footer>
        <Button
          variant="secondary"
          onClick={handleCancel}
          disabled={isLoading}
          className="w-[120px] rounded-full"
        >
          {cancelText}
        </Button>
        <Button
          variant={variant === 'danger' ? 'destructive' : 'primary'}
          onClick={handleConfirm}
          disabled={isLoading}
          className="w-[120px] rounded-full"
        >
          {isLoading ? '처리중...' : confirmText}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}
