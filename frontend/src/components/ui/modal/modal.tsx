'use client'

import React, { useEffect, useRef, useCallback, Fragment } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

// Modal 컴포넌트의 props 타입 정의
export interface ModalProps {
  open: boolean
  onClose?: () => void
  children: React.ReactNode
  className?: string
  closeOnOverlayClick?: boolean
  closeOnEsc?: boolean
  lockScroll?: boolean
  portalTarget?: HTMLElement | null
}

// Modal Context
interface ModalContextValue {
  open: boolean
  onClose: () => void
}

const ModalContext = React.createContext<ModalContextValue | undefined>(undefined)

const useModalContext = () => {
  const context = React.useContext(ModalContext)
  if (!context) {
    throw new Error('Modal compound components must be used within Modal')
  }
  return context
}

// Overlay 컴포넌트
interface OverlayProps {
  className?: string
  onClick?: () => void
  closeOnClick?: boolean
}

const Overlay = ({ className, onClick, closeOnClick = true }: OverlayProps) => {
  const { onClose } = useModalContext()

  const handleClick = useCallback(() => {
    if (closeOnClick) {
      onClick?.()
      onClose()
    }
  }, [closeOnClick, onClick, onClose])

  return (
    <div
      className={cn(
        'fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm',
        className
      )}
      onClick={handleClick}
      aria-hidden="true"
    />
  )
}

// Content 컴포넌트
interface ContentProps {
  children: React.ReactNode
  className?: string
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  position?: 'center' | 'top' | 'bottom'
}

const Content = ({
  children,
  className,
  size = 'md',
  position = 'center'
}: ContentProps) => {
  const contentRef = useRef<HTMLDivElement>(null)

  // 포커스 트랩 구현
  useEffect(() => {
    const element = contentRef.current
    if (!element) return

    // 첫 번째 포커스 가능한 요소에 포커스
    const focusableElements = element.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    const firstElement = focusableElements[0] as HTMLElement
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement

    firstElement?.focus()

    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault()
          lastElement?.focus()
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault()
          firstElement?.focus()
        }
      }
    }

    element.addEventListener('keydown', handleTabKey)
    return () => element.removeEventListener('keydown', handleTabKey)
  }, [])

  const sizeClasses = {
    sm: 'w-[320px]',
    md: 'w-[360px]',
    lg: 'w-[480px]',
    xl: 'w-[640px]',
    full: 'w-full max-w-[90vw]'
  }

  const positionClasses = {
    center: 'fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2',
    top: 'fixed left-1/2 top-20 -translate-x-1/2',
    bottom: 'fixed left-1/2 bottom-20 -translate-x-1/2'
  }

  return (
    <div
      ref={contentRef}
      className={cn(
        positionClasses[position],
        'z-[61] bg-white rounded-3xl overflow-hidden shadow-xl',
        sizeClasses[size],
        'animate-in fade-in-0 zoom-in-95 duration-200',
        className
      )}
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
    >
      {children}
    </div>
  )
}

// Header 컴포넌트
interface HeaderProps {
  children: React.ReactNode
  className?: string
  showCloseButton?: boolean
  showBackButton?: boolean
  onBack?: () => void
}

const Header = ({
  children,
  className,
  showCloseButton = true,
  showBackButton = false,
  onBack
}: HeaderProps) => {
  const { onClose } = useModalContext()

  return (
    <div className={cn(
      'flex items-center justify-center h-[60px] px-4 relative border-b border-gray-100',
      className
    )}>
      {showBackButton && (
        <button
          onClick={onBack || onClose}
          className="absolute left-4 p-2 rounded-full hover:bg-gray-100 transition-colors"
          aria-label="뒤로가기"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M15 18L9 12L15 6" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      )}

      <h2 className="text-[16px] font-semibold text-[#111111]">
        {children}
      </h2>

      {showCloseButton && !showBackButton && (
        <button
          onClick={onClose}
          className="absolute right-4 p-2 rounded-full hover:bg-gray-100 transition-colors"
          aria-label="닫기"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M8 8L16 16M16 8L8 16" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      )}
    </div>
  )
}

// Body 컴포넌트
interface BodyProps {
  children: React.ReactNode
  className?: string
}

const Body = ({ children, className }: BodyProps) => {
  return (
    <div className={cn('px-6 py-6', className)}>
      {children}
    </div>
  )
}

// Footer 컴포넌트
interface FooterProps {
  children: React.ReactNode
  className?: string
  variant?: 'default' | 'centered' | 'split'
}

const Footer = ({ children, className, variant = 'default' }: FooterProps) => {
  const variantClasses = {
    default: 'flex items-center justify-end gap-3',
    centered: 'flex items-center justify-center',
    split: 'flex items-center justify-between'
  }

  return (
    <div className={cn(
      'px-6 py-4 border-t border-gray-100',
      variantClasses[variant],
      className
    )}>
      {children}
    </div>
  )
}

// 메인 Modal 컴포넌트
const Modal = ({
  open,
  onClose = () => {},
  children,
  className,
  closeOnOverlayClick = true,
  closeOnEsc = true,
  lockScroll = true,
  portalTarget
}: ModalProps) => {
  // ESC 키 처리
  useEffect(() => {
    if (!open || !closeOnEsc) return

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [open, closeOnEsc, onClose])

  // 스크롤 락
  useEffect(() => {
    if (!lockScroll) return

    if (open) {
      const originalOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = originalOverflow
      }
    }
  }, [open, lockScroll])

  if (!open) return null

  const modalContent = (
    <ModalContext.Provider value={{ open, onClose }}>
      <div className={cn('modal-root', className)}>
        {React.Children.map(children, child => {
          // Overlay에 closeOnClick prop 전달
          if (React.isValidElement(child) && child.type === Overlay) {
            return React.cloneElement(child as React.ReactElement<OverlayProps>, {
              closeOnClick: closeOnOverlayClick
            })
          }
          return child
        })}
      </div>
    </ModalContext.Provider>
  )

  // 포털 사용
  if (typeof window !== 'undefined') {
    return createPortal(
      modalContent,
      portalTarget || document.body
    )
  }

  return null
}

// Compound Components 할당
Modal.Overlay = Overlay
Modal.Content = Content
Modal.Header = Header
Modal.Body = Body
Modal.Footer = Footer

export default Modal