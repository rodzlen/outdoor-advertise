'use client'

import React, { forwardRef, useEffect, useCallback } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { motion, AnimatePresence, type Variants } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ModalProps, ModalSize, ModalPosition } from '../store/modal-types'

// Size 클래스 매핑 - Figma 디자인 기반
const sizeClasses: Record<ModalSize, string> = {
  sm: 'max-w-[360px]', // 360px - 소형 모달
  md: 'max-w-[420px]', // 420px - 기본 모달 (Figma 기준)
  lg: 'max-w-[560px]', // 560px - 대형 모달
  xl: 'max-w-[720px]', // 720px - 특대형 모달
  full: 'max-w-[90vw]', // 90vw - 전체 화면
}

// Position 클래스 매핑
const positionClasses: Record<ModalPosition, string> = {
  center: 'items-center justify-center',
  top: 'items-start justify-center pt-20',
  bottom: 'items-end justify-center pb-20',
}

// Animation variants
const overlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
}

const contentVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.95,
    y: 10,
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      damping: 25,
      stiffness: 300,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 10,
    transition: {
      duration: 0.2,
    },
  },
}

// Modal Context for compound components
interface ModalContextValue {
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

// Main Modal Component with compound components
interface ModalComponent
  extends React.ForwardRefExoticComponent<ModalProps & React.RefAttributes<HTMLDivElement>> {
  Header: typeof ModalHeader
  Body: typeof ModalBody
  Footer: typeof ModalFooter
  Description: typeof ModalDescription
}

// Main Modal Component
const ModalRoot = forwardRef<HTMLDivElement, ModalProps>(
  (
    {
      open,
      onClose,
      children,
      size = 'md',
      position = 'center',
      animation = 'scale',
      closeOnOverlayClick = true,
      closeOnEsc = true,
      lockScroll = true,
      showOverlay = true,
      overlayClassName,
      contentClassName,
      portalContainer,
      preserveScrollBarGap = true,
      autoFocus = true,
      restoreFocus = true,
      modal = true, // 기본값은 modal
      ...props
    },
    ref
  ) => {
    // Body scroll lock
    useEffect(() => {
      if (!lockScroll || !open) return

      const originalStyle = {
        overflow: document.body.style.overflow,
        paddingRight: document.body.style.paddingRight,
      }

      // Calculate scrollbar width
      const scrollbarWidth = preserveScrollBarGap
        ? window.innerWidth - document.documentElement.clientWidth
        : 0

      document.body.style.overflow = 'hidden'
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`
      }

      return () => {
        document.body.style.overflow = originalStyle.overflow
        document.body.style.paddingRight = originalStyle.paddingRight
      }
    }, [open, lockScroll, preserveScrollBarGap])

    return (
      <Dialog.Root open={open} onOpenChange={onClose} modal={modal}>
        <AnimatePresence>
          {open && (
            <Dialog.Portal forceMount container={portalContainer}>
              <ModalContext.Provider value={{ onClose }}>
                {showOverlay && (
                  <Dialog.Overlay asChild forceMount>
                    <motion.div
                      className={cn('fixed inset-0 z-[200] bg-neutral-800/60', overlayClassName)}
                      initial="hidden"
                      animate="visible"
                      exit="hidden"
                      variants={overlayVariants}
                      transition={{ duration: 0.2 }}
                      onClick={closeOnOverlayClick ? onClose : undefined}
                    />
                  </Dialog.Overlay>
                )}

                <Dialog.Content
                  asChild
                  forceMount
                  onEscapeKeyDown={(e) => {
                    if (!closeOnEsc) {
                      e.preventDefault()
                    }
                  }}
                  onPointerDownOutside={(e) => {
                    if (!closeOnOverlayClick) {
                      e.preventDefault()
                    }
                  }}
                  onInteractOutside={(e) => {
                    if (!closeOnOverlayClick) {
                      e.preventDefault()
                    }
                  }}
                >
                  <motion.div
                    ref={ref}
                    className={cn(
                      'fixed inset-0 z-[200] flex',
                      positionClasses[position],
                      'pointer-events-none',
                      contentClassName
                    )}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    variants={animation !== 'none' ? contentVariants : undefined}
                    {...props}
                  >
                    <div
                      className={cn(
                        'pointer-events-auto relative w-full rounded-[40px] bg-white shadow-elevation-4',
                        sizeClasses[size],
                        'max-h-[90vh] overflow-hidden'
                      )}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {children}
                    </div>
                  </motion.div>
                </Dialog.Content>
              </ModalContext.Provider>
            </Dialog.Portal>
          )}
        </AnimatePresence>
      </Dialog.Root>
    )
  }
)

ModalRoot.displayName = 'Modal'

// Modal Header Component
interface ModalHeaderProps {
  children: ReactNode
  className?: string
  showCloseButton?: boolean
  showBackButton?: boolean
  onBack?: () => void
  closeButtonClassName?: string
}

export const ModalHeader = ({
  children,
  className,
  showCloseButton = true,
  showBackButton = false,
  onBack,
  closeButtonClassName,
}: ModalHeaderProps) => {
  const { onClose } = useModalContext()

  return (
    <div
      className={cn(
        'relative mb-5 flex h-auto items-center justify-center bg-white py-6',
        className
      )}
    >
      {showBackButton && (
        <button
          type="button"
          onClick={onBack || onClose}
          className="absolute top-1/2 left-6 -translate-y-1/2 rounded-full p-1 transition-colors hover:bg-neutral-50"
          aria-label="뒤로가기"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M15 18L9 12L15 6"
              stroke="#111111"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}

      <Dialog.Title asChild>
        <h2 className="text-2xl font-semibold text-neutral-800">{children}</h2>
      </Dialog.Title>

      {showCloseButton && (
        <Dialog.Close asChild>
          <button
            type="button"
            className={cn(
              'absolute top-5 right-6 rounded-full p-1 transition-colors hover:bg-neutral-50',
              closeButtonClassName
            )}
            aria-label="닫기"
          >
            <X className="h-6 w-6 text-neutral-800" />
          </button>
        </Dialog.Close>
      )}
    </div>
  )
}

// Modal Body Component
interface ModalBodyProps {
  children: ReactNode
  className?: string
}

export const ModalBody = ({ children, className }: ModalBodyProps) => {
  return <div className={cn('max-h-[60vh] overflow-y-auto px-6 pb-10', className)}>{children}</div>
}

// Modal Footer Component
interface ModalFooterProps {
  children: ReactNode
  className?: string
  variant?: 'default' | 'centered' | 'split'
}

export const ModalFooter = ({ children, className, variant = 'default' }: ModalFooterProps) => {
  const variantClasses = {
    default: 'flex items-center justify-center gap-4',
    centered: 'flex items-center justify-center gap-4',
    split: 'flex items-center justify-between',
  }

  return (
    <div
      className={cn(
        'flex h-20 items-center bg-white px-[30px]',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </div>
  )
}

// Modal Description Component (for accessibility)
interface ModalDescriptionProps {
  children: ReactNode
  className?: string
  visuallyHidden?: boolean
}

export const ModalDescription = ({
  children,
  className,
  visuallyHidden = false,
}: ModalDescriptionProps) => {
  return (
    <Dialog.Description asChild className={cn(visuallyHidden && 'sr-only', className)}>
      <p className="text-sm text-gray-600">{children}</p>
    </Dialog.Description>
  )
}

// Create Modal component with compound components
const Modal = ModalRoot as ModalComponent

// Assign compound components
Modal.Header = ModalHeader
Modal.Body = ModalBody
Modal.Footer = ModalFooter
Modal.Description = ModalDescription

// Export the complete Modal component
export { Modal }

// Type exports
import type { ReactNode } from 'react'

export type { ModalProps, ModalSize, ModalPosition } from '../store/modal-types'
