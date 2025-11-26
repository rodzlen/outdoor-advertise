import type { 
  AdminCampaignNoticeListType, 
  CampaignNoticeType 
} from '@/generated/swagger/@types/data-contracts'

// API 응답을 그대로 사용
export type NotificationResponse = AdminCampaignNoticeListType
export type NotificationItem = CampaignNoticeType

// 신규 문의 관리 상태
export interface NotificationManagementState {
  isLoading: boolean
  error: string | null
  data?: NotificationResponse
}