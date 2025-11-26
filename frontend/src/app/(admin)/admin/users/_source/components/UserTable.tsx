'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Trash2, User, Building, Mail, Phone, Calendar } from 'lucide-react'
import type { UserListResponse } from '../types/user'

interface UserTableProps {
  data?: UserListResponse
  isLoading: boolean
  error: any
  selectedUsers: Set<string>
  onSelectedUsersChange: (users: Set<string>) => void
  onDeleteUsers: (userIds: string[]) => void
  isDeleting: boolean
}

export function UserTable({
  data,
  isLoading,
  error,
  selectedUsers,
  onSelectedUsersChange,
  onDeleteUsers,
  isDeleting,
}: UserTableProps) {
  const users = data?.results || []

  // 전체 선택/해제
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allUserIds = new Set(users.map(user => user.id))
      onSelectedUsersChange(allUserIds)
    } else {
      onSelectedUsersChange(new Set())
    }
  }

  // 개별 선택/해제
  const handleSelectUser = (userId: string, checked: boolean) => {
    const newSelected = new Set(selectedUsers)
    if (checked) {
      newSelected.add(userId)
    } else {
      newSelected.delete(userId)
    }
    onSelectedUsersChange(newSelected)
  }

  // 선택된 유저 삭제
  const handleDeleteSelected = () => {
    const selectedUserIds = Array.from(selectedUsers)
    onDeleteUsers(selectedUserIds)
  }

  // 날짜 포맷팅
  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // 로딩 상태
  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-purple-200 border-t-purple-600"></div>
        <p className="mt-2 text-gray-600">유저 목록을 불러오는 중...</p>
      </div>
    )
  }

  // 에러 상태
  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-600">유저 목록을 불러오는데 실패했습니다.</p>
        <p className="text-sm text-gray-500 mt-1">{error.message}</p>
      </div>
    )
  }

  // 데이터 없음
  if (users.length === 0) {
    return (
      <div className="p-8 text-center">
        <User className="mx-auto h-12 w-12 text-gray-400" />
        <p className="mt-2 text-gray-600">등록된 유저가 없습니다.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* 테이블 헤더 - 선택된 항목 삭제 */}
      {selectedUsers.size > 0 && (
        <div className="flex items-center justify-between bg-purple-50 px-4 py-3 rounded-lg">
          <span className="text-sm font-medium text-purple-700">
            {selectedUsers.size}명의 유저가 선택되었습니다
          </span>
          <Button
            onClick={handleDeleteSelected}
            disabled={isDeleting}
            size="sm"
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            {isDeleting ? '삭제 중...' : '선택 삭제'}
          </Button>
        </div>
      )}

      {/* 테이블 */}
      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="min-w-full bg-white">
          <thead className="bg-gray-50">
            <tr>
              <th className="w-12 px-4 py-3">
                <input
                  type="checkbox"
                  checked={selectedUsers.size === users.length && users.length > 0}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                이름
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                회사명
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                이메일
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                전화번호
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                최근 로그인
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                가입일
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-4 py-4">
                  <input
                    type="checkbox"
                    checked={selectedUsers.has(user.id)}
                    onChange={(e) => handleSelectUser(user.id, e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <User className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm font-medium text-gray-900">{user.name}</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <Building className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-900">{user.company_name}</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <Mail className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-900">{user.email}</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <Phone className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-900">{user.phone || '-'}</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-900">
                      {formatDate(user.last_login)}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-900">
                      {formatDate(user.created_at)}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  )
}