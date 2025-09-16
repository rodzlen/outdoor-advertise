// Main Modal Component
export { default as Modal } from './modal'
export type { ModalProps } from './modal'

// Modal Provider and Context
export { ModalProvider, useModalProvider } from './modal-provider'
export type { ModalOptions, ModalType } from './modal-provider'

// Modal Hooks
export { useModal, usePromiseModal, useStepModal } from './use-modal'

// Modal Variants
export { ModalVariants } from './modal-variants'

// Re-export all modal variants for convenience
export {
  ModalVariants as Modals
} from './modal-variants'