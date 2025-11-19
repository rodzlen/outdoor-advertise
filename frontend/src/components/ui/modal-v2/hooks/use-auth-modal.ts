'use client'

import { useModalStore } from '../store/modal-store'

/**
 * useAuthModal - 전역 인증 모달 관리 훅
 *
 * 어디서든 이 훅을 사용하여 로그인/회원가입 모달을 제어할 수 있습니다.
 *
 * @example
 * const { openLoginModal, openSignupModal } = useAuthModal()
 *
 * // 로그인 모달 열기
 * openLoginModal()
 *
 * // 회원가입 모달 열기
 * openSignupModal()
 */
export const useAuthModal = () => {
  const store = useModalStore()

  return {
    // 로그인 모달 열기
    openLoginModal: store.openLoginModal,

    // 회원가입 모달 열기
    openSignupModal: store.openSignupModal,

    // 추가 정보 입력 모달 열기
    openAdditionalInfoModal: store.openAdditionalInfoModal,

    // 비밀번호 재설정 모달 열기
    openPasswordResetModal: store.openPasswordResetModal,

    // 모든 인증 모달 닫기
    closeAuthModals: store.closeAuthModals,

    // 로그인 <-> 회원가입 전환
    switchAuthModal: store.switchAuthModal,

    // 현재 모달 상태
    isLoginOpen: store.globalModals.login,
    isSignupOpen: store.globalModals.signup,
    isAdditionalInfoOpen: store.globalModals.additionalInfo,
    isPasswordResetOpen: store.globalModals.passwordReset,
  }
}