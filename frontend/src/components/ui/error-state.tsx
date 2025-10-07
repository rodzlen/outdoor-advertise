'use client'

import { Button } from './button'
import { AlertCircle, RefreshCcw } from 'lucide-react'

interface ErrorStateProps {
  title?: string
  message?: string
  onRetry?: () => void
  showRetry?: boolean
  className?: string
  icon?: React.ReactNode
}

export function ErrorState({
  title = '오류가 발생했습니다',
  message = '잠시 후 다시 시도해주세요.',
  onRetry,
  showRetry = true,
  className = '',
  icon,
}: ErrorStateProps) {
  return (
    <div className={`min-h-[400px] flex items-center justify-center ${className}`}>
      <div className="text-center max-w-md mx-auto px-4">
        {/* 아이콘 */}
        <div className="flex justify-center mb-4">
          {icon || (
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
          )}
        </div>

        {/* 타이틀 */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {title}
        </h3>

        {/* 메시지 */}
        <p className="text-sm text-gray-600 mb-6">
          {message}
        </p>

        {/* 재시도 버튼 */}
        {showRetry && onRetry && (
          <Button
            onClick={onRetry}
            variant="default"
            className="bg-brand-primary hover:bg-brand-primary-dark"
          >
            <RefreshCcw className="w-4 h-4 mr-2" />
            다시 시도
          </Button>
        )}
      </div>
    </div>
  )
}

// 간단한 인라인 에러 메시지를 위한 컴포넌트
interface InlineErrorProps {
  message: string
  className?: string
}

export function InlineError({ message, className = '' }: InlineErrorProps) {
  return (
    <div className={`flex items-center gap-2 text-red-600 text-sm ${className}`}>
      <AlertCircle className="w-4 h-4 flex-shrink-0" />
      <span>{message}</span>
    </div>
  )
}