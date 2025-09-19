'use client'

import { useState, useCallback, useRef, useEffect, useContext } from 'react'
import { ModalProviderContext } from './modal-provider'
import type { ModalOptions } from './modal-provider'

// useModal 훅의 반환 타입 (Provider 없는 경우)
interface SimpleModalReturn {
  isOpen: boolean
  open: () => void
  close: () => void
  toggle: () => void
}

// useModal 훅의 반환 타입 (Provider 있는 경우)
interface UseModalReturn extends SimpleModalReturn {
  openModal?: (options: ModalOptions) => string
  closeModal?: (id?: string) => void
  closeAllModals?: () => void
}

// 단일 모달 관리를 위한 훅 (Provider 없이도 동작)
export const useModal = (initialState: boolean = false): UseModalReturn => {
  const [isOpen, setIsOpen] = useState(initialState)

  // Provider가 있는지 확인 (에러를 던지지 않음)
  const modalProvider = useContext(ModalProviderContext)

  const open = useCallback(() => {
    setIsOpen(true)
  }, [])

  const close = useCallback(() => {
    setIsOpen(false)
  }, [])

  const toggle = useCallback(() => {
    setIsOpen(prev => !prev)
  }, [])

  // Provider가 있으면 provider의 메서드들도 반환
  if (modalProvider) {
    return {
      isOpen,
      open,
      close,
      toggle,
      ...modalProvider
    }
  }

  // Provider가 없으면 기본 기능만 반환
  return {
    isOpen,
    open,
    close,
    toggle
  }
}

// Promise 기반 모달을 위한 훅
interface UsePromiseModalReturn {
  openConfirmModal: (options: Omit<ModalOptions, 'type' | 'onConfirm' | 'onCancel'>) => Promise<boolean>
  openAlertModal: (options: Omit<ModalOptions, 'type'>) => Promise<void>
  openFormModal: <T = unknown>(options: Omit<ModalOptions, 'type'>) => Promise<T | null>
}

export const usePromiseModal = (): UsePromiseModalReturn => {
  const modalProvider = useContext(ModalProviderContext)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const promiseResolvers = useRef<Map<string, any>>(new Map())

  if (!modalProvider) {
    throw new Error('usePromiseModal must be used within ModalProvider')
  }

  const { openModal, closeModal } = modalProvider

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      promiseResolvers.current.forEach((resolver) => {
        resolver(false)
      })
      promiseResolvers.current.clear()
    }
  }, [])

  const openConfirmModal = useCallback((
    options: Omit<ModalOptions, 'type' | 'onConfirm' | 'onCancel'>
  ): Promise<boolean> => {
    return new Promise((resolve) => {
      const modalId = openModal({
        ...options,
        type: 'confirm',
        onConfirm: () => {
          resolve(true)
          closeModal(modalId)
          promiseResolvers.current.delete(modalId)
        },
        onCancel: () => {
          resolve(false)
          closeModal(modalId)
          promiseResolvers.current.delete(modalId)
        }
      })

      promiseResolvers.current.set(modalId, resolve)
    })
  }, [openModal, closeModal])

  const openAlertModal = useCallback((
    options: Omit<ModalOptions, 'type'>
  ): Promise<void> => {
    return new Promise((resolve) => {
      const modalId = openModal({
        ...options,
        type: 'alert',
        onConfirm: () => {
          resolve()
          closeModal(modalId)
          promiseResolvers.current.delete(modalId)
        }
      })

      promiseResolvers.current.set(modalId, resolve)
    })
  }, [openModal, closeModal])

  const openFormModal = useCallback(<T = unknown>(
    options: Omit<ModalOptions, 'type'>
  ): Promise<T | null> => {
    return new Promise((resolve) => {
      const modalId = openModal({
        ...options,
        type: 'form',
        onConfirm: () => {
          // Form 모달의 경우 사용자가 직접 데이터를 처리해야 함
          closeModal(modalId)
          promiseResolvers.current.delete(modalId)
        },
        onCancel: () => {
          resolve(null)
          closeModal(modalId)
          promiseResolvers.current.delete(modalId)
        }
      })

      promiseResolvers.current.set(modalId, resolve)
    })
  }, [openModal, closeModal])

  return {
    openConfirmModal,
    openAlertModal,
    openFormModal
  }
}

// 단계별 모달을 위한 훅
interface UseStepModalReturn {
  currentStep: number
  totalSteps: number
  nextStep: () => void
  prevStep: () => void
  goToStep: (step: number) => void
  resetSteps: () => void
  isFirstStep: boolean
  isLastStep: boolean
}

export const useStepModal = (totalSteps: number): UseStepModalReturn => {
  const [currentStep, setCurrentStep] = useState(1)

  const nextStep = useCallback(() => {
    setCurrentStep(prev => Math.min(prev + 1, totalSteps))
  }, [totalSteps])

  const prevStep = useCallback(() => {
    setCurrentStep(prev => Math.max(prev - 1, 1))
  }, [])

  const goToStep = useCallback((step: number) => {
    if (step >= 1 && step <= totalSteps) {
      setCurrentStep(step)
    }
  }, [totalSteps])

  const resetSteps = useCallback(() => {
    setCurrentStep(1)
  }, [])

  return {
    currentStep,
    totalSteps,
    nextStep,
    prevStep,
    goToStep,
    resetSteps,
    isFirstStep: currentStep === 1,
    isLastStep: currentStep === totalSteps
  }
}