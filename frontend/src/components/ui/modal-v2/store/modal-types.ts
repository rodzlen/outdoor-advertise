import type { ReactNode } from 'react'

// Modal 크기 정의
export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full'

// Modal 위치 정의
export type ModalPosition = 'center' | 'top' | 'bottom'

// Modal 애니메이션 타입
export type ModalAnimation = 'fade' | 'slide' | 'scale' | 'none'

// 기본 Modal Props
export interface ModalProps {
  open: boolean
  onClose: () => void
  children: ReactNode
  size?: ModalSize
  position?: ModalPosition
  animation?: ModalAnimation
  closeOnOverlayClick?: boolean
  closeOnEsc?: boolean
  lockScroll?: boolean
  showOverlay?: boolean
  overlayClassName?: string
  contentClassName?: string
  portalContainer?: HTMLElement | null
  preserveScrollBarGap?: boolean
  autoFocus?: boolean
  restoreFocus?: boolean
  modal?: boolean // true면 modal dialog, false면 non-modal dialog
}

// Modal 인스턴스 타입
export interface ModalInstance {
  id: string
  component: React.ComponentType<any>
  props?: any
  options?: Partial<ModalProps>
}

// Modal Store State
export interface ModalStore {
  // 동적 모달 관리
  modals: Map<string, ModalInstance>

  // 전역 모달 상태
  globalModals: {
    login: boolean
    signup: boolean
    additionalInfo: boolean
    passwordReset: boolean
    confirm: boolean
    alert: boolean
  }

  // 액션
  openModal: (id: string, modal: Omit<ModalInstance, 'id'>) => void
  closeModal: (id: string) => void
  closeAllModals: () => void

  // 전역 모달 액션
  openLoginModal: () => void
  openSignupModal: () => void
  openAdditionalInfoModal: () => void
  openPasswordResetModal: () => void
  closeAuthModals: () => void
  switchAuthModal: () => void
}

// Confirm Modal Props
export interface ConfirmModalProps {
  open: boolean
  onClose: () => void
  title: string
  message: string | ReactNode
  confirmText?: string
  cancelText?: string
  onConfirm: () => void | Promise<void>
  onCancel?: () => void
  variant?: 'info' | 'warning' | 'danger' | 'success'
  loading?: boolean
}

// Alert Modal Props
export interface AlertModalProps {
  open: boolean
  onClose: () => void
  title: string
  message?: string | ReactNode
  type?: 'info' | 'success' | 'warning' | 'error'
  buttonText?: string
  onConfirm?: () => void | Promise<void>
}

// Form Modal Props
export interface FormModalProps<T = any> {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  onSubmit: (data: T) => void | Promise<void>
  children: ReactNode
  submitText?: string
  cancelText?: string
  loading?: boolean
}