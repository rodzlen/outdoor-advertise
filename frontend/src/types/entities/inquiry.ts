import { User } from './user'

export interface Inquiry {
  id: string
  userId: string
  user?: User
  category: 'media' | 'campaign' | 'account' | 'other'
  relatedId?: string     // 관련 매체/캠페인 ID
  relatedType?: 'media' | 'campaign'
  subject: string
  message: string
  attachments?: string[]
  status: 'pending' | 'processing' | 'completed' | 'cancelled'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  assignedTo?: string    // 담당 관리자 ID
  adminResponse?: string
  internalNote?: string  // 내부 메모
  createdAt: string
  respondedAt?: string
  completedAt?: string
}
