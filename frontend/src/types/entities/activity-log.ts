export interface ActivityLog {
  id: string
  adminId: string
  action: 'create' | 'update' | 'delete' | 'approve' | 'reject' | 'login'
  entity: 'media' | 'campaign' | 'user' | 'inquiry' | 'system'
  entityId?: string
  changes?: Record<string, unknown>
  ipAddress?: string
  userAgent?: string
  createdAt: string
}
