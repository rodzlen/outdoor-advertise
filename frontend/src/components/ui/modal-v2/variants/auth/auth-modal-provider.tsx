'use client'

import React from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { LoginModal } from './login-modal'
import { SignupModal } from './signup-modal'
import { AdditionalInfoModal } from './additional-info-modal'
import { PasswordResetModal } from './password-reset-modal'
import { useModalStore } from '../../store/modal-store'
import { QUERY_KEY_MEDIA_BILLBOARD_AD_API } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import { QUERY_KEY_MEDIA_ELEVATOR_AD_API } from '@/generated/swagger/MediaElevatorAd/MediaElevatorAd.query'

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
  const queryClient = useQueryClient()
  const { globalModals, closeAuthModals, switchAuthModal, openPasswordResetModal, openLoginModal } = useModalStore()

  const handleAuthSuccess = () => {
    // 🚀 로그인 성공 후 미디어리스트 캐시 무효화 (북마크 상태 업데이트)
    queryClient.invalidateQueries({
      queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_LIST(),
    })

    // 🚀 엘리베이터 리스트도 캐시 무효화
    queryClient.invalidateQueries({
      queryKey: QUERY_KEY_MEDIA_ELEVATOR_AD_API.V_1_MEDIAS_ELEVATOR_SINGLE_LIST(),
    })

    console.log('✅ 로그인 성공! 전광판 및 엘리베이터 미디어리스트 캐시 무효화 완료')
  }

  return (
    <>
      <LoginModal
        isOpen={globalModals.login}
        onClose={closeAuthModals}
        onSwitchToSignup={switchAuthModal}
        onSwitchToPasswordReset={openPasswordResetModal}
        onSuccess={handleAuthSuccess}
      />
      <SignupModal
        isOpen={globalModals.signup}
        onClose={closeAuthModals}
        onSwitchToLogin={switchAuthModal}
        onSuccess={handleAuthSuccess}
      />
      <PasswordResetModal
        isOpen={globalModals.passwordReset}
        onClose={closeAuthModals}
        onSwitchToLogin={openLoginModal}
      />
      <AdditionalInfoModal
        onSuccess={handleAuthSuccess}
      />
    </>
  )
}
