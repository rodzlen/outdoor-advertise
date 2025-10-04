'use client'

import { Loader2 } from 'lucide-react'

interface LoadingStateProps {
  message?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  fullScreen?: boolean
  variant?: 'default' | 'primary' | 'minimal'
}

export function LoadingState({
  message = '로딩 중입니다...',
  size = 'md',
  className = '',
  fullScreen = false,
  variant = 'default',
}: LoadingStateProps) {
  const sizeClasses = {
    sm: 'h-6 w-6',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16',
  }

  const containerClasses = fullScreen
    ? 'min-h-screen'
    : 'min-h-[400px]'

  if (variant === 'minimal') {
    return (
      <div className={`flex items-center justify-center p-4 ${className}`}>
        <Loader2 className={`${sizeClasses[size]} animate-spin text-brand-primary`} />
      </div>
    )
  }

  if (variant === 'primary') {
    return (
      <div className={`${containerClasses} flex items-center justify-center ${className}`}>
        <div className="text-center">
          <div className={`animate-spin rounded-full ${sizeClasses[size]} border-b-2 border-brand-primary mx-auto mb-4`}></div>
          {message && (
            <p className="text-gray-600 text-sm">{message}</p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className={`${containerClasses} flex items-center justify-center ${className}`}>
      <div className="text-center">
        <div className="relative inline-flex">
          <div className={`${sizeClasses[size]} rounded-full border-4 border-gray-200`}></div>
          <div className={`${sizeClasses[size]} rounded-full border-4 border-brand-primary border-t-transparent animate-spin absolute top-0 left-0`}></div>
        </div>
        {message && (
          <p className="mt-4 text-gray-600 text-sm">{message}</p>
        )}
      </div>
    </div>
  )
}

// 인라인 로딩을 위한 스피너 컴포넌트
interface SpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
}

export function Spinner({ size = 'sm', className = '' }: SpinnerProps) {
  const sizeClasses = {
    xs: 'h-3 w-3',
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
  }

  return (
    <Loader2 className={`${sizeClasses[size]} animate-spin ${className}`} />
  )
}