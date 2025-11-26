'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Eye, Building, Calendar, AlertCircle } from 'lucide-react'
import type { NotificationItem } from '../types/notification'

interface NotificationTableProps {
  notifications: NotificationItem[]
  isLoading: boolean
  error: string | null
}

export function NotificationTable({ notifications, isLoading, error }: NotificationTableProps) {
  const router = useRouter()
  const queryClient = useQueryClient()

  // 캠페인 상세 페이지로 이동
  const handleViewCampaign = async (campaignId: number) => {
    try {
      // 1. 캠페인 상세 페이지로 먼저 이동 (백엔드에서 is_viewed를 true로 업데이트)
      router.push(`/admin/campaigns/${campaignId}`)
      
      // 2. 약간의 지연 후 알림 쿼리 무효화 (백엔드 업데이트가 완료될 시간 제공)
      setTimeout(() => {
        queryClient.invalidateQueries({
          predicate: (query) => 
            query.queryKey[0] === 'V_1_ADMINS_CAMPAIGNS_NOTIFICATIONS_RETRIEVE'
        })
        
        // 추가로 refetch도 강제 실행
        queryClient.refetchQueries({
          predicate: (query) => 
            query.queryKey[0] === 'V_1_ADMINS_CAMPAIGNS_NOTIFICATIONS_RETRIEVE'
        })
      }, 500) // 500ms 후 실행
      
    } catch (error) {
      // 에러가 있어도 페이지 이동은 진행
      router.push(`/admin/campaigns/${campaignId}`)
    }
  }

  // 로딩 상태
  if (isLoading) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white">
        <div className="p-8 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-purple-200 border-t-purple-600"></div>
          <p className="mt-2 text-gray-600">신규 문의를 불러오는 중...</p>
        </div>
      </div>
    )
  }

  // 에러 상태
  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-white">
        <div className="p-8 text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-red-400" />
          <p className="mt-2 text-red-600">신규 문의를 불러오는데 실패했습니다.</p>
          <p className="mt-1 text-sm text-gray-500">{error}</p>
        </div>
      </div>
    )
  }

  // 데이터 없음
  if (notifications.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white">
        <div className="p-8 text-center">
          <Calendar className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-2 text-gray-600">새로운 문의가 없습니다.</p>
          <p className="mt-1 text-sm text-gray-500">모든 문의가 확인되었습니다.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      {/* 테이블 헤더 */}
      <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
        <h3 className="text-lg font-medium text-gray-900">
          신규 문의 목록 ({notifications.length}건)
        </h3>
        <p className="mt-1 text-sm text-gray-600">확인이 필요한 캠페인 문의입니다.</p>
      </div>

      {/* 테이블 */}
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">
                캠페인 제목
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">
                회사명
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">
                캠페인 ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">
                액션
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {notifications.map((notification) => (
              <tr key={notification.campaign_id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <Calendar className="mr-3 h-4 w-4 flex-shrink-0 text-purple-400" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{notification.title}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <Building className="mr-2 h-4 w-4 text-gray-400" />
                    <span className="text-sm text-gray-900">{notification.company_name}</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm text-gray-500">#{notification.campaign_id}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleViewCampaign(notification.campaign_id)}
                    className="flex items-center gap-2"
                  >
                    <Eye className="h-4 w-4" />
                    보기
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
