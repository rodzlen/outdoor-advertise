'use client'

import { useV1AdminsCampaignsNotificationsRetrieveQuery } from '@/generated/swagger/AdminsCampaign/AdminsCampaign.query'
import type { NotificationManagementState } from '../types/notification'

export function useNotifications() {
  // API 호출 - 신규 문의 조회
  const { data, isLoading, error, refetch } = useV1AdminsCampaignsNotificationsRetrieveQuery({
    options: {
      refetchInterval: 5 * 60 * 1000, // 5분마다 자동 새로고침
      refetchIntervalInBackground: true, // 백그라운드에서도 새로고침
    },
  })

  // 상태 관리
  const state: NotificationManagementState = {
    isLoading,
    error: error?.message || null,
    data,
  }

  // 신규 문의 개수
  const notificationCount = data?.count || 0

  // 신규 문의 목록
  const notifications = data?.campaigns || []

  return {
    // 상태
    ...state,
    
    // 데이터
    notificationCount,
    notifications,
    
    // 액션
    refetch,
  }
}