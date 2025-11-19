import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type { ModalStore, ModalInstance } from './modal-types'

export const useModalStore = create<ModalStore>()(
  devtools(
    (set, get) => ({
      // 초기 상태
      modals: new Map(),
      globalModals: {
        login: false,
        signup: false,
        additionalInfo: false,
        passwordReset: false,
        confirm: false,
        alert: false
      },

      // 동적 모달 관리
      openModal: (id, modal) =>
        set((state) => {
          const newModals = new Map(state.modals)
          newModals.set(id, { id, ...modal })
          return { modals: newModals }
        }, false, 'openModal'),

      closeModal: (id) =>
        set((state) => {
          const newModals = new Map(state.modals)
          newModals.delete(id)
          return { modals: newModals }
        }, false, 'closeModal'),

      closeAllModals: () =>
        set(
          {
            modals: new Map(),
            globalModals: {
              login: false,
              signup: false,
              additionalInfo: false,
              passwordReset: false,
              confirm: false,
              alert: false
            }
          },
          false,
          'closeAllModals'
        ),

      // 인증 모달 관리
      openLoginModal: () =>
        set(
          (state) => ({
            globalModals: {
              ...state.globalModals,
              login: true,
              signup: false
            }
          }),
          false,
          'openLoginModal'
        ),

      openSignupModal: () =>
        set(
          (state) => ({
            globalModals: {
              ...state.globalModals,
              signup: true,
              login: false
            }
          }),
          false,
          'openSignupModal'
        ),

      openAdditionalInfoModal: () =>
        set(
          (state) => ({
            globalModals: {
              ...state.globalModals,
              additionalInfo: true,
              login: false,
              signup: false
            }
          }),
          false,
          'openAdditionalInfoModal'
        ),

      closeAuthModals: () =>
        set(
          (state) => ({
            globalModals: {
              ...state.globalModals,
              login: false,
              signup: false,
              additionalInfo: false,
              passwordReset: false
            }
          }),
          false,
          'closeAuthModals'
        ),

      switchAuthModal: () =>
        set(
          (state) => ({
            globalModals: {
              ...state.globalModals,
              login: !state.globalModals.login,
              signup: !state.globalModals.signup
            }
          }),
          false,
          'switchAuthModal'
        ),

      openPasswordResetModal: () =>
        set(
          (state) => ({
            globalModals: {
              ...state.globalModals,
              passwordReset: true,
              login: false,
              signup: false
            }
          }),
          false,
          'openPasswordResetModal'
        )
    }),
    {
      name: 'modal-store'
    }
  )
)