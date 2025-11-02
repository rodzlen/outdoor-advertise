'use client'

import { useState, useCallback } from 'react'

type ModalType = 'detail' | 'share' | 'campaign' | 'login'

interface ModalStates {
  detail: boolean
  share: boolean
  campaign: boolean
  login: boolean
}

interface UseModalStateResult {
  modalStates: ModalStates
  openModal: (modalType: ModalType) => void
  closeModal: (modalType: ModalType) => void
}

/**
 * 여러 모달의 열림/닫힘 상태를 통합 관리하는 훅
 *
 * @returns 모달 상태 객체와 열기/닫기 헬퍼 함수
 */
export function useModalState(): UseModalStateResult {
  const [modalStates, setModalStates] = useState<ModalStates>({
    detail: false,
    share: false,
    campaign: false,
    login: false,
  })

  const openModal = useCallback((modalType: ModalType) => {
    setModalStates(prev => ({
      ...prev,
      [modalType]: true,
    }))
  }, [])

  const closeModal = useCallback((modalType: ModalType) => {
    setModalStates(prev => ({
      ...prev,
      [modalType]: false,
    }))
  }, [])

  return {
    modalStates,
    openModal,
    closeModal,
  }
}
