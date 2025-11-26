'use client'

import React from 'react'
import { Card } from '@/components/ui/card'
import { UserTable } from './_source/components/UserTable'
import { UserFilters } from './_source/components/UserFilters'
import { UserPagination } from './_source/components/UserPagination'
import { useUserManagement } from './_source/hooks/useUserManagement'

export default function UsersPage() {
  const {
    data,
    isLoading,
    error,
    selectedUsers,
    setSelectedUsers,
    searchKeyword,
    setSearchKeyword,
    orderBy,
    setOrderBy,
    currentPage,
    setCurrentPage,
    refetch,
    deleteUsers,
    isDeleting
  } = useUserManagement()

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* 페이지 헤더 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">유저 관리</h1>
            <p className="mt-2 text-sm text-gray-600">
              등록된 유저를 관리하고 필요시 삭제할 수 있습니다.
            </p>
          </div>
        </div>

        {/* 필터 및 검색 */}
        <Card className="p-6">
          <UserFilters
            searchKeyword={searchKeyword}
            onSearchChange={setSearchKeyword}
            orderBy={orderBy}
            onOrderChange={setOrderBy}
            onRefresh={refetch}
          />
        </Card>

        {/* 유저 테이블 */}
        <Card className="overflow-hidden">
          <UserTable
            data={data}
            isLoading={isLoading}
            error={error}
            selectedUsers={selectedUsers}
            onSelectedUsersChange={setSelectedUsers}
            onDeleteUsers={deleteUsers}
            isDeleting={isDeleting}
          />
          <UserPagination
            data={data}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
          />
        </Card>
      </div>
    </div>
  )
}