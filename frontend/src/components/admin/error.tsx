'use client'

import React from 'react'
import { AlertCircle, RefreshCw, Home, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils/cn'

interface ErrorMessageProps {
  title?: string
  message?: string
  onRetry?: () => void
  className?: string
}

export function ErrorMessage({
  title = '오류가 발생했습니다',
  message = '일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
  onRetry,
  className,
}: ErrorMessageProps) {
  return (
    <div className={cn('bg-red-50 border border-red-200 rounded-lg p-4', className)}>
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />
        <div className="flex-1">
          <h3 className="font-medium text-red-900">{title}</h3>
          <p className="mt-1 text-sm text-red-700">{message}</p>
          {onRetry && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="mt-3"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              다시 시도
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

interface ErrorPageProps {
  statusCode?: number
  title?: string
  message?: string
  onRetry?: () => void
  onGoHome?: () => void
  onGoBack?: () => void
}

export function ErrorPage({
  statusCode,
  title,
  message,
  onRetry,
  onGoHome,
  onGoBack,
}: ErrorPageProps) {
  const getErrorInfo = () => {
    if (title && message) {
      return { title, message }
    }

    switch (statusCode) {
      case 404:
        return {
          title: '페이지를 찾을 수 없습니다',
          message: '요청하신 페이지가 존재하지 않거나 이동되었습니다.',
        }
      case 403:
        return {
          title: '접근 권한이 없습니다',
          message: '이 페이지에 접근할 권한이 없습니다.',
        }
      case 500:
        return {
          title: '서버 오류가 발생했습니다',
          message: '서버에 일시적인 문제가 발생했습니다. 잠시 후 다시 시도해주세요.',
        }
      default:
        return {
          title: '오류가 발생했습니다',
          message: '요청을 처리하는 중 문제가 발생했습니다.',
        }
    }
  }

  const { title: errorTitle, message: errorMessage } = getErrorInfo()

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center max-w-md">
        {statusCode && (
          <div className="text-6xl font-bold text-gray-300 mb-4">
            {statusCode}
          </div>
        )}
        <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-6" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{errorTitle}</h1>
        <p className="text-gray-600 mb-8">{errorMessage}</p>
        <div className="flex items-center justify-center gap-3">
          {onGoBack && (
            <Button variant="outline" onClick={onGoBack}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              이전 페이지
            </Button>
          )}
          {onRetry && (
            <Button variant="outline" onClick={onRetry}>
              <RefreshCw className="w-4 h-4 mr-2" />
              다시 시도
            </Button>
          )}
          {onGoHome && (
            <Button onClick={onGoHome}>
              <Home className="w-4 h-4 mr-2" />
              홈으로
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
}

interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ComponentType<{ error?: Error; reset: () => void }>
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  reset = () => {
    this.setState({ hasError: false, error: undefined })
  }

  render() {
    if (this.state.hasError) {
      const FallbackComponent = this.props.fallback || DefaultErrorFallback
      return <FallbackComponent error={this.state.error} reset={this.reset} />
    }

    return this.props.children
  }
}

interface ErrorFallbackProps {
  error?: Error
  reset: () => void
}

function DefaultErrorFallback({ error, reset }: ErrorFallbackProps) {
  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <div className="text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          예기치 않은 오류가 발생했습니다
        </h2>
        <p className="text-gray-600 mb-4">
          {error?.message || '알 수 없는 오류가 발생했습니다.'}
        </p>
        <Button onClick={reset}>
          <RefreshCw className="w-4 h-4 mr-2" />
          다시 시도
        </Button>
      </div>
    </div>
  )
}

// Empty state component
interface EmptyStateProps {
  icon?: React.ReactNode
  title?: string
  message?: string
  action?: {
    label: string
    onClick: () => void
  }
  className?: string
}

export function EmptyState({
  icon,
  title = '데이터가 없습니다',
  message = '표시할 데이터가 없습니다.',
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('text-center py-12', className)}>
      {icon && <div className="mb-4">{icon}</div>}
      <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-500 mb-6">{message}</p>
      {action && (
        <Button onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  )
}