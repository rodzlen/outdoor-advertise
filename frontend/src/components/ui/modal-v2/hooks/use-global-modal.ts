'use client'

import { useCallback } from 'react'
import { useModalStore } from '../store/modal-store'
import type { ConfirmModalProps, AlertModalProps } from '../store/modal-types'

// Promise 기반 확인 모달을 위한 타입
interface ConfirmOptions {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  variant?: 'info' | 'warning' | 'danger' | 'success'
}

interface AlertOptions {
  title: string
  message: string
  type?: 'info' | 'success' | 'warning' | 'error'
  buttonText?: string
}

// 전역 모달 관리 훅
export const useGlobalModal = () => {
  const store = useModalStore()

  // Promise 기반 confirm 모달
  const confirm = useCallback(
    (options: ConfirmOptions): Promise<boolean> => {
      return new Promise((resolve) => {
        const modalId = `confirm-${Date.now()}`

        // 동적 컴포넌트 import를 위한 lazy loading
        import('../variants/confirm-modal').then(({ ConfirmModal }) => {
          store.openModal(modalId, {
            component: ConfirmModal,
            props: {
              ...options,
              open: true,
              onConfirm: () => {
                resolve(true)
                store.closeModal(modalId)
              },
              onCancel: () => {
                resolve(false)
                store.closeModal(modalId)
              },
              onClose: () => {
                resolve(false)
                store.closeModal(modalId)
              }
            } as ConfirmModalProps
          })
        })
      })
    },
    [store]
  )

  // Promise 기반 alert 모달
  const alert = useCallback(
    (options: AlertOptions): Promise<void> => {
      return new Promise((resolve) => {
        const modalId = `alert-${Date.now()}`

        // 동적 컴포넌트 import를 위한 lazy loading
        import('../variants/alert-modal').then(({ AlertModal }) => {
          store.openModal(modalId, {
            component: AlertModal,
            props: {
              ...options,
              open: true,
              onClose: () => {
                resolve()
                store.closeModal(modalId)
              }
            } as AlertModalProps
          })
        })
      })
    },
    [store]
  )

  return {
    // 인증 모달
    openLoginModal: store.openLoginModal,
    openSignupModal: store.openSignupModal,
    closeAuthModals: store.closeAuthModals,
    switchAuthModal: store.switchAuthModal,

    // 전역 모달 상태
    isLoginOpen: store.globalModals.login,
    isSignupOpen: store.globalModals.signup,

    // 동적 모달
    openModal: store.openModal,
    closeModal: store.closeModal,
    closeAllModals: store.closeAllModals,

    // Promise 기반 모달
    confirm,
    alert
  }
}