// Core Modal Component
export { Modal } from './core/modal'
export type { ModalProps, ModalSize, ModalPosition } from './store/modal-types'

// Modal Store
export { useModalStore } from './store/modal-store'

// Hooks
export { useModal } from './hooks/use-modal'
export { useGlobalModal } from './hooks/use-global-modal'
export { useAuthModal } from './hooks/use-auth-modal'

// Modal Variants
export { ConfirmModal } from './variants/confirm-modal'
export { AlertModal } from './variants/alert-modal'

// Auth Modal Components
export { LoginModal } from './variants/auth/login-modal'
export { SignupModal } from './variants/auth/signup-modal'
export { AuthModalProvider } from './variants/auth/auth-modal-provider'

// Type exports
export type {
  ModalStore,
  ModalInstance,
  ConfirmModalProps,
  AlertModalProps,
  FormModalProps
} from './store/modal-types'