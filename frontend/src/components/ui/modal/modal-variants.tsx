'use client'

import React from 'react'
import Modal from './modal'
import { cn } from '@/lib/utils'

// 공통 버튼 컴포넌트
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  children: React.ReactNode
}

const Button = ({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonProps) => {
  const variantClasses = {
    primary: 'bg-neutral-800 text-white hover:bg-gray-800',
    secondary: 'bg-white text-neutral-600 border border-neutral-200 hover:bg-gray-50',
    ghost: 'bg-transparent text-neutral-600 hover:bg-gray-50'
  }

  const sizeClasses = {
    sm: 'px-3 py-2 text-[12px]',
    md: 'px-5 py-3.5 text-[14px]',
    lg: 'px-6 py-4 text-[16px]',
    xl: 'px-8 py-5 text-[18px]',
    full: 'w-full px-5 py-3.5 text-[14px]'
  }

  return (
    <button
      className={cn(
        'rounded-full font-medium transition-colors min-w-[80px]',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

// Confirm Modal
interface ConfirmModalProps {
  open: boolean
  onClose: () => void
  title?: string
  message?: string | React.ReactNode
  confirmText?: string
  cancelText?: string
  onConfirm?: () => void | Promise<void>
  onCancel?: () => void
  confirmButtonVariant?: 'primary' | 'secondary'
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}

const ConfirmModal = ({
  open,
  onClose,
  title = '확인',
  message = '계속하시겠습니까?',
  confirmText = '확인',
  cancelText = '취소',
  onConfirm,
  onCancel,
  confirmButtonVariant = 'primary',
  size = 'md'
}: ConfirmModalProps) => {
  const [isLoading, setIsLoading] = React.useState(false)

  const handleConfirm = async () => {
    try {
      setIsLoading(true)
      await onConfirm?.()
      onClose()
    } catch (error) {
      console.error('Confirm action failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    onCancel?.()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose}>
      <Modal.Overlay />
      <Modal.Content size={size}>
        <Modal.Header showCloseButton={false}>{title}</Modal.Header>
        <Modal.Body className="flex flex-col items-center text-center py-8">
          {typeof message === 'string' ? (
            <p className="text-[14px] text-neutral-500">{message}</p>
          ) : (
            message
          )}
        </Modal.Body>
        <Modal.Footer variant="centered">
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={handleCancel}
              disabled={isLoading}
            >
              {cancelText}
            </Button>
            <Button
              variant={confirmButtonVariant}
              onClick={handleConfirm}
              disabled={isLoading}
            >
              {isLoading ? '처리중...' : confirmText}
            </Button>
          </div>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  )
}

// Alert Modal
interface AlertModalProps {
  open: boolean
  onClose: () => void
  title?: string
  message?: string | React.ReactNode
  confirmText?: string
  onConfirm?: () => void
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}

const AlertModal = ({
  open,
  onClose,
  title = '알림',
  message = '',
  confirmText = '확인',
  onConfirm,
  size = 'md'
}: AlertModalProps) => {
  const handleConfirm = () => {
    onConfirm?.()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose}>
      <Modal.Overlay />
      <Modal.Content size={size}>
        <div className="h-[60px]" /> {/* 빈 헤더 */}
        <Modal.Body className="flex flex-col items-center text-center py-8">
          <h3 className="text-[16px] font-semibold text-neutral-800 mb-2">
            {title}
          </h3>
          {message && (
            typeof message === 'string' ? (
              <p className="text-[14px] text-neutral-500">{message}</p>
            ) : (
              message
            )
          )}
        </Modal.Body>
        <Modal.Footer variant="centered">
          <Button
            variant="primary"
            onClick={handleConfirm}
          >
            {confirmText}
          </Button>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  )
}

// Form Modal
interface FormModalProps {
  open: boolean
  onClose: () => void
  title?: string
  formContent?: React.ReactNode
  submitText?: string
  cancelText?: string
  onSubmit?: () => void | Promise<void>
  onCancel?: () => void
  showBackButton?: boolean
  onBack?: () => void
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}

const FormModal = ({
  open,
  onClose,
  title = '입력',
  formContent,
  submitText = '저장',
  cancelText = '취소',
  onSubmit,
  onCancel,
  showBackButton = false,
  onBack,
  size = 'md'
}: FormModalProps) => {
  const [isLoading, setIsLoading] = React.useState(false)

  const handleSubmit = async () => {
    try {
      setIsLoading(true)
      await onSubmit?.()
      onClose()
    } catch (error) {
      console.error('Form submission failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    onCancel?.()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose}>
      <Modal.Overlay />
      <Modal.Content size={size}>
        <Modal.Header
          showCloseButton={!showBackButton}
          showBackButton={showBackButton}
          onBack={onBack}
        >
          {title}
        </Modal.Header>
        <Modal.Body>
          {formContent}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={handleCancel}
            disabled={isLoading}
          >
            {cancelText}
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? '처리중...' : submitText}
          </Button>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  )
}

// Menu Modal
interface MenuItemType {
  label: string
  icon?: React.ReactNode
  onClick: () => void
  divider?: boolean
  disabled?: boolean
}

interface MenuModalProps {
  open: boolean
  onClose: () => void
  title?: string
  menuItems?: MenuItemType[]
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}

const MenuModal = ({
  open,
  onClose,
  title = '더보기',
  menuItems = [],
  size = 'md'
}: MenuModalProps) => {
  return (
    <Modal open={open} onClose={onClose}>
      <Modal.Overlay />
      <Modal.Content size={size}>
        <Modal.Header>{title}</Modal.Header>
        <div className="py-6">
          {menuItems.map((item, index) => (
            <React.Fragment key={index}>
              {item.divider && index > 0 && (
                <div className="h-px bg-neutral-100 mx-6 my-0" />
              )}
              <button
                className={cn(
                  "w-full px-6 py-3 flex items-center justify-between transition-colors",
                  item.disabled
                    ? "opacity-50 cursor-not-allowed"
                    : "hover:bg-neutral-50"
                )}
                onClick={() => {
                  if (!item.disabled) {
                    item.onClick()
                    onClose()
                  }
                }}
                disabled={item.disabled}
              >
                <div className="flex items-center gap-4">
                  {item.icon && (
                    <span className="flex-shrink-0">{item.icon}</span>
                  )}
                  <span className="text-[16px] text-neutral-800">
                    {item.label}
                  </span>
                </div>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M9 6L15 12L9 18"
                    stroke="#111111"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </React.Fragment>
          ))}
        </div>
      </Modal.Content>
    </Modal>
  )
}

// 특별한 모달들

// Share Modal (링크 복사)
interface ShareModalProps {
  open: boolean
  onClose: () => void
  onBack?: () => void
  url?: string
}

const ShareModal = ({
  open,
  onClose,
  onBack,
  url
}: ShareModalProps) => {
  const [shareUrl, setShareUrl] = React.useState('')

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      setShareUrl(url || window.location.href)
    }
  }, [url])
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      alert('링크가 복사되었습니다!')
      onClose()
    } catch (error) {
      alert('링크 복사에 실패했습니다.')
    }
  }

  return (
    <Modal open={open} onClose={onClose}>
      <Modal.Overlay />
      <Modal.Content size="md">
        <Modal.Header showBackButton showCloseButton={false} onBack={onBack}>
          공유하기
        </Modal.Header>
        <Modal.Body className="flex flex-col items-center gap-3 py-10">
          <button
            onClick={handleCopyLink}
            className="flex flex-col items-center gap-3 p-4 hover:bg-neutral-50 rounded-lg transition-colors"
          >
            <div className="w-12 h-12 bg-neutral-300 rounded-full flex items-center justify-center relative">
              <div className="absolute w-[14px] h-[18px] bg-white border border-neutral-300 rounded-sm left-[13px] top-[18px]"></div>
              <div className="absolute w-[14px] h-[18px] bg-white border border-neutral-300 rounded-sm left-[20px] top-[12px]"></div>
            </div>
            <span className="text-[16px] text-neutral-800">링크복사</span>
          </button>
        </Modal.Body>
      </Modal.Content>
    </Modal>
  )
}

// Loading Modal
interface LoadingModalProps {
  open: boolean
  message?: string
}

const LoadingModal = ({
  open,
  message = '처리중입니다...'
}: LoadingModalProps) => {
  return (
    <Modal open={open} onClose={() => {}} closeOnEsc={false} closeOnOverlayClick={false}>
      <Modal.Overlay />
      <Modal.Content size="sm">
        <Modal.Body className="flex flex-col items-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-neutral-800 mb-4" />
          <p className="text-[14px] text-neutral-500">{message}</p>
        </Modal.Body>
      </Modal.Content>
    </Modal>
  )
}

export const ModalVariants = {
  Confirm: ConfirmModal,
  Alert: AlertModal,
  Form: FormModal,
  Menu: MenuModal,
  Share: ShareModal,
  Loading: LoadingModal
}