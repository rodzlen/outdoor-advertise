// Campaign 관련 공통 타입 정의
import type { Media, MediaCategory } from '@/lib/server/mockDb'

// Re-export MediaCategory
export type { MediaCategory }

// 캠페인 상태
export type CampaignStatus = 'planning' | 'inquiring' | 'active' | 'completed'

// 사용자 권한
export type UserRole = 'owner' | 'viewer' | 'admin'

// 캠페인 뷰 모드
export type CampaignViewMode = 'ai-report' | 'detail' | 'edit' | 'preview'

// 기능 플래그
export interface CampaignFeatures {
  // 기능 토글
  enableEdit: boolean
  enableInquiry: boolean
  enableAnalysis: boolean
  enableComments: boolean
  enableHistory: boolean
  enableMap: boolean
  enableMediaManagement: boolean
  enableExport: boolean

  // 뷰 설정
  viewMode: CampaignViewMode
  userRole: UserRole

  // 권한 설정
  canEdit: boolean
  canDelete: boolean
  canInquire: boolean
  canComment: boolean
  canExport: boolean
}

// 미디어 관련 타입
export interface MediaItem extends Media {
  quantity: number
  isSelected?: boolean
  isDeleted?: boolean
}

export interface MediaFilter {
  category?: MediaCategory
  priceRange?: {
    min: number
    max: number
  }
  location?: string[]
  searchTerm?: string
}

// 캠페인 데이터
export interface CampaignData {
  id: string
  name: string
  status: CampaignStatus
  createdAt: string
  updatedAt: string
  totalBudget: number
  startDate?: string
  endDate?: string
  description?: string
  targetAudience?: string
  objectives?: string[]
}

// AI 분석 리포트
export interface AIAnalysisData {
  summary: string
  recommendations: Array<{
    mediaId: string
    quantity: number
    reason: string
  }>
  expectedReach: number
  expectedImpressions: number
  roi: number
}

// 캠페인 액션
export type CampaignAction =
  | { type: 'EDIT_MODE'; payload: boolean }
  | { type: 'UPDATE_MEDIA'; payload: { mediaId: string; quantity: number } }
  | { type: 'DELETE_MEDIA'; payload: string }
  | { type: 'FILTER_MEDIA'; payload: MediaFilter }
  | { type: 'SUBMIT_INQUIRY'; payload?: unknown }
  | { type: 'SAVE_CHANGES'; payload?: unknown }
  | { type: 'CANCEL_CHANGES' }
  | { type: 'EXPORT_REPORT'; format: 'pdf' | 'excel' }

// 캠페인 이벤트 핸들러
export interface CampaignEventHandlers {
  onEdit?: () => void
  onSave?: (data: unknown) => void | Promise<void>
  onCancel?: () => void
  onInquiry?: () => void | Promise<void>
  onMediaUpdate?: (mediaId: string, quantity: number) => void
  onMediaDelete?: (mediaId: string) => void
  onFilterChange?: (filter: MediaFilter) => void
  onExport?: (format: 'pdf' | 'excel') => void
}

// 캠페인 페이지 Props
export interface CampaignPageProps {
  campaignId: string
  type: CampaignViewMode
  features?: Partial<CampaignFeatures>
  customSections?: React.ComponentType[]
  handlers?: CampaignEventHandlers
}

// 캠페인 레이아웃 Props
export interface CampaignLayoutProps {
  mode: CampaignViewMode
  features: CampaignFeatures
  children: React.ReactNode
  className?: string
}