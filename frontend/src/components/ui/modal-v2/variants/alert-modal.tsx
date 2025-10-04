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
  buttonText = '확인'
}: AlertModalProps) => {

  return (
    <Modal open={open} onClose={onClose} size="sm">
      <Modal.Header showCloseButton={false}>
        {title}
      </Modal.Header>
      <Modal.Body className="text-center">
        <p className="text-[16px] text-neutral-600">{message}</p>
      </Modal.Body>
      <Modal.Footer>
        <Button
          variant={type === 'error' ? 'destructive' : 'primary'}
          onClick={onClose}
          className="w-full"
        >
          {buttonText}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}