'use client'

import React from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { RefreshCw } from 'lucide-react'
import { NotificationCard } from './_source/components/NotificationCard'
import { NotificationTable } from './_source/components/NotificationTable'
import { useNotifications } from './_source/hooks/useNotifications'

export default function InquiriesPage() {
  const {
    isLoading,
    error,
    notificationCount,
    notifications,
    refetch,
  } = useNotifications()

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* 페이지 헤더 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">신규 문의 내역</h1>
            <p className="mt-2 text-sm text-gray-600">
              확인하지 않은 새로운 캠페인 문의를 관리합니다.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            새로고침
          </Button>
        </div>

        {/* 신규 문의 카드 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <NotificationCard count={notificationCount} />
        </div>

        {/* 신규 문의 테이블 */}
        <Card className="overflow-hidden">
          <NotificationTable
            notifications={notifications}
            isLoading={isLoading}
            error={error}
          />
        </Card>
      </div>
    </div>
  )
}