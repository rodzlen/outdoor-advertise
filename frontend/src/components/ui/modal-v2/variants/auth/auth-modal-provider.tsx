'use client'

import React from 'react'
import { LoginModal } from './login-modal'
import { SignupModal } from './signup-modal'
import { useModalStore } from '../../store/modal-store'

/**
 * AuthModalProvider - 전역 인증 모달 관리 컴포넌트
 *
 * 앱의 최상위 레벨에 한 번만 추가하면 어디서든 useAuthModal 훅으로
 * 로그인/회원가입 모달을 열 수 있습니다.
 *
 * @example
 * // app/layout.tsx
 * <AuthModalProvider />
 */
export function AuthModalProvider() {
  const { globalModals, closeAuthModals, switchAuthModal } = useModalStore()

  return (
    <>
      <LoginModal
        isOpen={globalModals.login}
        onClose={closeAuthModals}
        onSwitchToSignup={switchAuthModal}
      />
      <SignupModal
        isOpen={globalModals.signup}
        onClose={closeAuthModals}
        onSwitchToLogin={switchAuthModal}
      />
    </>
  )
}