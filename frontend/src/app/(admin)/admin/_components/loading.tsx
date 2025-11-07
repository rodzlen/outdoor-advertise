'use client'

import React from 'react'
import { cn } from '@/lib/utils'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

export function LoadingSpinner({ size = 'md', className }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-2',
    lg: 'w-12 h-12 border-3',
    xl: 'w-16 h-16 border-4',
  }

  return (
    <div className={cn('flex items-center justify-center', className)}>
      <div
        className={cn(
          'animate-spin rounded-full border-gray-300 border-t-purple-600',
          sizeClasses[size]
        )}
      />
    </div>
  )
}

interface LoadingOverlayProps {
  message?: string
}

export function LoadingOverlay({ message = '로딩 중...' }: LoadingOverlayProps) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/30">
      <LoadingSpinner size="lg" className="mb-4" />
      <p className="text-lg font-semibold text-neutral-800">{message}</p>
    </div>
  )
}

interface LoadingPageProps {
  message?: string
}

export function LoadingPage({ message = '페이지를 불러오는 중입니다...' }: LoadingPageProps) {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <LoadingSpinner size="xl" className="mb-6" />
        <p className="text-lg text-gray-600">{message}</p>
      </div>
    </div>
  )
}

interface LoadingCardProps {
  rows?: number
}

export function LoadingCard({ rows = 3 }: LoadingCardProps) {
  return (
    <div className="animate-pulse rounded-lg border border-gray-200 bg-white p-6">
      <div className="mb-4 h-4 w-3/4 rounded bg-gray-200"></div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="mb-3 h-3 w-full rounded bg-gray-200"></div>
      ))}
    </div>
  )
}

interface LoadingTableProps {
  rows?: number
  columns?: number
}

export function LoadingTable({ rows = 5, columns = 4 }: LoadingTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <div className="border-b border-gray-200 bg-gray-50 p-4">
        <div className="flex gap-4">
          {Array.from({ length: columns }).map((_, i) => (
            <div key={i} className="h-4 flex-1 rounded bg-gray-300"></div>
          ))}
        </div>
      </div>
      <div className="space-y-4 p-4">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div key={rowIndex} className="flex gap-4">
            {Array.from({ length: columns }).map((_, colIndex) => (
              <div
                key={colIndex}
                className="h-3 flex-1 animate-pulse rounded bg-gray-200"
                style={{
                  animationDelay: `${(rowIndex * columns + colIndex) * 100}ms`,
                }}
              ></div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

interface LoadingButtonProps {
  size?: 'sm' | 'md' | 'lg'
  variant?: 'primary' | 'secondary' | 'ghost'
  children?: React.ReactNode
  className?: string
}

export function LoadingButton({
  size = 'md',
  variant = 'primary',
  children = '처리 중...',
  className,
}: LoadingButtonProps) {
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg',
  }

  const variantClasses = {
    primary: 'bg-purple-600 text-white',
    secondary: 'bg-gray-200 text-gray-700',
    ghost: 'bg-transparent text-gray-700',
  }

  return (
    <button
      disabled
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium disabled:cursor-not-allowed disabled:opacity-50',
        sizeClasses[size],
        variantClasses[variant],
        className
      )}
    >
      <LoadingSpinner size="sm" className="mr-2" />
      {children}
    </button>
  )
}
