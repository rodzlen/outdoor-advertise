import { useState, useEffect } from 'react'

export interface Toast {
  id: string
  title?: string
  description?: string
  variant?: 'default' | 'destructive'
  duration?: number
}

interface ToastState {
  toasts: Toast[]
  addToast: (toast: Omit<Toast, 'id'>) => void
  removeToast: (id: string) => void
}

const toastState: ToastState = {
  toasts: [],
  addToast: () => {},
  removeToast: () => {}
}

let toastId = 0

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([])

  const toast = (props: Omit<Toast, 'id'>) => {
    const id = String(++toastId)
    const newToast: Toast = {
      ...props,
      id,
      duration: props.duration ?? 5000,
      variant: props.variant ?? 'default'
    }

    setToasts((prev) => [...prev, newToast])

    // Auto remove toast after duration
    if (newToast.duration && newToast.duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, newToast.duration)
    }

    return {
      id,
      dismiss: () => setToasts((prev) => prev.filter((t) => t.id !== id))
    }
  }

  const dismiss = (toastId?: string) => {
    if (toastId) {
      setToasts((prev) => prev.filter((t) => t.id !== toastId))
    } else {
      setToasts([])
    }
  }

  return {
    toast,
    dismiss,
    toasts
  }
}