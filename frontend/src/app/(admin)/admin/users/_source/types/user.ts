import type { AdminUserType, PaginatedAdminUserListType } from '@/generated/swagger/@types/data-contracts'

// API 응답을 그대로 사용
export type User = AdminUserType
export type UserListResponse = PaginatedAdminUserListType

// 정렬 옵션 (백엔드 API 스펙에 맞춤: asc=오름차순, desc=내림차순)
export type UserOrderBy = 'asc' | 'desc'

// 필터 상태
export interface UserFilters {
  keyword: string
  orderBy: UserOrderBy
}

// 유저 관리 상태
export interface UserManagementState {
  selectedUsers: Set<string>
  searchKeyword: string
  orderBy: UserOrderBy
  currentPage: number
}

// 유저 삭제 요청
export interface UserDeleteRequest {
  user_ids: string[]
}