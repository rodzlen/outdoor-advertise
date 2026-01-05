'use client'

import { useEffect, useState, useMemo } from 'react'
import {
  useV1UsersMeRetrieveQuery,
  useV1UsersMeUpdatePartialUpdateMutation,
  useV1UsersPasswordChangeCreateMutation,
} from '@/generated/swagger/UserUser/UserUser.query'
import type { UserProfileType } from '@/generated/swagger/@types/data-contracts'

export interface User {
  id: string
  email: string
  name: string
  company?: string
  phone?: string
  type: 'enterprise' | 'local' | 'admin'
  createdAt?: string
}

// 쿠키에서 토큰 가져오기
function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) return parts.pop()?.split(';').shift() || null
  return null
}

// UserProfileType을 User 타입으로 변환
function mapProfileToUser(profile: UserProfileType): User {
  return {
    id: profile.id,
    email: profile.email,
    name: profile.name,
    company: profile.company_name || '',
    phone: profile.phone || '',
    type: 'local',
    // createdAt은 백엔드에서 제공하지 않으므로 생략
  }
}

export function useAuth() {
  // 토큰 존재 여부 확인 (클라이언트에서만)
  const [hasToken, setHasToken] = useState(false)

  useEffect(() => {
    const token = getCookie('access_token')
    setHasToken(!!token)

    // 토큰 변경 감지를 위한 폴링 (1초마다 체크)
    const interval = setInterval(() => {
      const currentToken = getCookie('access_token')
      setHasToken(!!currentToken)
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  // 프로필 조회 Query - 토큰이 있을 때만 실행
  const {
    data: profileData,
    isLoading,
    error: queryError,
    refetch,
  } = useV1UsersMeRetrieveQuery({
    options: {
      enabled: hasToken, // ⭐ 토큰이 있을 때만 Query 실행
      staleTime: 1000 * 60 * 5, // 5분
      // retry, refetchOnWindowFocus 등은 QueryProvider에서 전역 설정됨
    },
  })

  // 프로필 수정 Mutation
  const { mutateAsync: updateProfileMutation } = useV1UsersMeUpdatePartialUpdateMutation({
    options: {
      onSuccess: () => {
        // 프로필 수정 성공 시 데이터 다시 가져오기
        refetch()
      },
    },
  })

  // 비밀번호 변경 Mutation
  const { mutateAsync: changePasswordMutation } = useV1UsersPasswordChangeCreateMutation({})

  // useMemo로 user 객체를 메모이제이션하여 불필요한 재생성 방지
  const user = useMemo(() => {
    return profileData ? mapProfileToUser(profileData) : null
  }, [profileData])

  const error = queryError ? '사용자 정보를 불러오는데 실패했습니다.' : null

  const updateUser = async (updates: Partial<User>) => {
    if (!user) return { success: false, error: '사용자 정보가 없습니다.' }

    try {
      // undefined가 아닌 필드만 포함 (변경된 필드만 전송)
      const data: Record<string, string> = {}
      if (updates.company !== undefined) data.company_name = updates.company
      if (updates.name !== undefined) data.name = updates.name
      if (updates.phone !== undefined) data.phone = updates.phone

      await updateProfileMutation({ data })
      return { success: true }
    } catch (err: any) {
      console.error('Failed to update user:', err)
      const errorMessage = err?.response?.data?.error || '사용자 정보 업데이트에 실패했습니다.'
      return { success: false, error: errorMessage }
    }
  }

  const changePassword = async (passwordData: { currentPassword: string; newPassword: string }) => {
    try {
      await changePasswordMutation({
        data: {
          current_password: passwordData.currentPassword,
          new_password: passwordData.newPassword,
          new_password_confirm: passwordData.newPassword,
        },
      })
      return { success: true, message: '비밀번호가 성공적으로 변경되었습니다.' }
    } catch (err: any) {
      console.error('Failed to change password:', err)
      
      let errorMessage = '비밀번호 변경에 실패했습니다.'
      
      if (err?.response?.data) {
        const errorData = err.response.data
        
        // Django REST framework 스타일 에러 처리
        if (errorData.current_password && Array.isArray(errorData.current_password)) {
          errorMessage = errorData.current_password[0]
        } else if (errorData.new_password && Array.isArray(errorData.new_password)) {
          errorMessage = errorData.new_password[0]
        } else if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
          errorMessage = errorData.non_field_errors[0]
        } else if (errorData.error) {
          errorMessage = errorData.error
        } else if (errorData.detail) {
          errorMessage = errorData.detail
        }
      }
      
      return { success: false, error: errorMessage }
    }
  }

  return {
    user,
    isLoading,
    error,
    isAuthenticated: !!user,
    updateUser,
    changePassword,
    refetch,
  }
}
