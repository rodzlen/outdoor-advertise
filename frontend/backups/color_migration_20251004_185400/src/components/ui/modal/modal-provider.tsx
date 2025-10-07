'use client'

import React, { createContext, useContext, useState, useCallback, useRef } from 'react'
import Modal from './modal'
import { ModalVariants } from './modal-variants'

// 모달 타입 정의
export type ModalType = 'confirm' | 'alert' | 'form' | 'menu' | 'custom'

// 모달 옵션 인터페이스
export interface ModalOptions {
  type?: ModalType
  title?: string
  message?: string | React.ReactNode
  confirmText?: string
  cancelText?: string
  onConfirm?: () => void | Promise<void>
  onCancel?: () => void
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  position?: 'center' | 'top' | 'bottom'
  closeOnOverlayClick?: boolean
  closeOnEsc?: boolean
  showCloseButton?: boolean
  showBackButton?: boolean
  onBack?: () => void
  menuItems?: Array<{
    label: string
    icon?: React.ReactNode
    onClick: () => void
    divider?: boolean
  }>
  formContent?: React.ReactNode
  customContent?: React.ReactNode
  className?: string
}

// 모달 컨텍스트 인터페이스
interface ModalContextValue {
  openModal: (options: ModalOptions) => string
  closeModal: (id?: string) => void
  closeAllModals: () => void
  updateModal: (id: string, options: Partial<ModalOptions>) => void
}

// 모달 상태 인터페이스
interface ModalState extends ModalOptions {
  id: string
  isOpen: boolean
}

export const ModalProviderContext = createContext<ModalContextValue | undefined>(undefined)

export const useModalProvider = () => {
  const context = useContext(ModalProviderContext)
  if (!context) {
    throw new Error('useModalProvider must be used within ModalProvider')
  }
  return context
}

interface ModalProviderProps {
  children: React.ReactNode
}

export const ModalProvider = ({ children }: ModalProviderProps) => {
  const [modals, setModals] = useState<ModalState[]>([])
  const modalIdCounter = useRef(0)

  // 모달 열기
  const openModal = useCallback((options: ModalOptions): string => {
    const id = `modal-${++modalIdCounter.current}`
    const newModal: ModalState = {
      ...options,
      id,
      isOpen: true
    }

    setModals(prev => [...prev, newModal])
    return id
  }, [])

  // 특정 모달 닫기
  const closeModal = useCallback((id?: string) => {
    if (id) {
      setModals(prev => prev.map(modal =>
        modal.id === id ? { ...modal, isOpen: false } : modal
      ))
      // 애니메이션 후 제거
      setTimeout(() => {
        setModals(prev => prev.filter(modal => modal.id !== id))
      }, 200)
    } else {
      // ID가 없으면 가장 최근 모달 닫기
      setModals(prev => {
        if (prev.length === 0) return prev
        const updated = [...prev]
        updated[updated.length - 1].isOpen = false

        setTimeout(() => {
          setModals(current => current.slice(0, -1))
        }, 200)

        return updated
      })
    }
  }, [])

  // 모든 모달 닫기
  const closeAllModals = useCallback(() => {
    setModals(prev => prev.map(modal => ({ ...modal, isOpen: false })))
    setTimeout(() => {
      setModals([])
    }, 200)
  }, [])

  // 모달 업데이트
  const updateModal = useCallback((id: string, options: Partial<ModalOptions>) => {
    setModals(prev => prev.map(modal =>
      modal.id === id ? { ...modal, ...options } : modal
    ))
  }, [])

  const renderModal = (modal: ModalState) => {
    const { type = 'custom', ...modalProps } = modal

    switch (type) {
      case 'confirm':
        return (
          <ModalVariants.Confirm
            key={modal.id}
            open={modal.isOpen}
            onClose={() => closeModal(modal.id)}
            {...modalProps}
          />
        )
      case 'alert':
        return (
          <ModalVariants.Alert
            key={modal.id}
            open={modal.isOpen}
            onClose={() => closeModal(modal.id)}
            {...modalProps}
          />
        )
      case 'form':
        return (
          <ModalVariants.Form
            key={modal.id}
            open={modal.isOpen}
            onClose={() => closeModal(modal.id)}
            {...modalProps}
          />
        )
      case 'menu':
        return (
          <ModalVariants.Menu
            key={modal.id}
            open={modal.isOpen}
            onClose={() => closeModal(modal.id)}
            {...modalProps}
          />
        )
      case 'custom':
      default:
        return (
          <Modal
            key={modal.id}
            open={modal.isOpen}
            onClose={() => closeModal(modal.id)}
            closeOnOverlayClick={modal.closeOnOverlayClick}
            closeOnEsc={modal.closeOnEsc}
            className={modal.className}
          >
            {modal.customContent}
          </Modal>
        )
    }
  }

  return (
    <ModalProviderContext.Provider
      value={{
        openModal,
        closeModal,
        closeAllModals,
        updateModal
      }}
    >
      {children}
      {modals.map(renderModal)}
    </ModalProviderContext.Provider>
  )
}