'use client'

import { useState, useCallback } from 'react'
import {
  useV1AdminsUsersListQuery,
  useV1AdminsUsersDeleteCreateMutation,
} from '@/generated/swagger/AdminsUser/AdminsUser.query'
import type { UserOrderBy, UserManagementState } from '../types/user'

const PAGE_SIZE = 20

export function useUserManagement() {
  // 상태 관리
  const [state, setState] = useState<UserManagementState>({
    selectedUsers: new Set(),
    searchKeyword: '',
    orderBy: 'desc', // desc: 최신 가입순 (내림차순), asc: 오래된 가입순 (오름차순)
    currentPage: 1,
  })

  // API 호출
  const { data, isLoading, error, refetch } = useV1AdminsUsersListQuery({
    variables: {
      query: {
        page: state.currentPage,
        size: PAGE_SIZE,
        ...(state.searchKeyword.trim() && { keyword: state.searchKeyword.trim() }),
        order_by: state.orderBy as any,
      },
    },
  })

  // 삭제 Mutation
  const deleteUserMutation = useV1AdminsUsersDeleteCreateMutation({
    options: {
      onSuccess: () => {
        // 삭제 성공 시 선택 상태 초기화 및 데이터 새로고침
        setState(prev => ({ ...prev, selectedUsers: new Set() }))
        refetch()
      },
    },
  })

  // 상태 업데이트 헬퍼 함수들
  const setSelectedUsers = useCallback((users: Set<string>) => {
    setState(prev => ({ ...prev, selectedUsers: users }))
  }, [])

  const setSearchKeyword = useCallback((keyword: string) => {
    setState(prev => ({ 
      ...prev, 
      searchKeyword: keyword,
      currentPage: 1 // 검색 시 첫 페이지로 이동
    }))
  }, [])

  const setOrderBy = useCallback((orderBy: UserOrderBy) => {
    setState(prev => ({ 
      ...prev, 
      orderBy,
      currentPage: 1 // 정렬 변경 시 첫 페이지로 이동
    }))
  }, [])

  const setCurrentPage = useCallback((page: number) => {
    setState(prev => ({ ...prev, currentPage: page }))
  }, [])

  // 유저 삭제 함수
  const deleteUsers = useCallback(async (userIds: string[]) => {
    if (userIds.length === 0) {
      alert('삭제할 유저를 선택해주세요.')
      return
    }

    const confirmMessage = `선택한 ${userIds.length}명의 유저를 삭제하시겠습니까?`
    if (!confirm(confirmMessage)) {
      return
    }

    try {
      await deleteUserMutation.mutateAsync({
        data: { user_ids: userIds }
      })
    } catch (error) {
      console.error('유저 삭제 실패:', error)
      alert('유저 삭제에 실패했습니다.')
    }
  }, [deleteUserMutation])

  return {
    // 데이터
    data,
    isLoading,
    error,
    
    // 상태
    selectedUsers: state.selectedUsers,
    searchKeyword: state.searchKeyword,
    orderBy: state.orderBy,
    currentPage: state.currentPage,
    
    // 상태 업데이트 함수들
    setSelectedUsers,
    setSearchKeyword,
    setOrderBy,
    setCurrentPage,
    
    // 액션
    refetch,
    deleteUsers,
    isDeleting: deleteUserMutation.isPending,
  }
}