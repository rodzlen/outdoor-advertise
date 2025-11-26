'use client'

import React from 'react'
import { Card } from '@/components/ui/card'
import { MessageSquare } from 'lucide-react'

interface NotificationCardProps {
  count: number
}

export function NotificationCard({ count }: NotificationCardProps) {
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">신규 문의</p>
          <p className="text-3xl font-bold text-purple-600">{count}</p>
          <p className="text-sm text-gray-600 mt-1">
            확인이 필요한 새로운 캠페인 문의
          </p>
        </div>
        <MessageSquare className="h-12 w-12 text-purple-400" />
      </div>
    </Card>
  )
}