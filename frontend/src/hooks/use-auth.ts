'use client'

import { useState, useEffect } from 'react'
import { AuthService } from '@/services/auth.service'

export interface User {
  id: string
  email: string
  name: string
  company?: string
  phone?: string
  type: 'enterprise' | 'local' | 'admin'
  createdAt: string
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchUser = async () => {
      try {
        setIsLoading(true)
        const data = await AuthService.me()
        setUser({
          id: String(data.id),
          email: data.email,
          name: data.name,
          company: (data as any).company_name,
          phone: data.phone,
          type: 'local',
          createdAt: new Date().toISOString(),
        })
      } catch (err) {
        console.error('Failed to fetch user:', err)
        setError('사용자 정보를 불러오는데 실패했습니다.')
        setUser(null)
      } finally {
        setIsLoading(false)
      }
    }

    fetchUser()
  }, [])

  const updateUser = async (updates: Partial<User>) => {
    if (!user) return

    try {
      const payload: any = {}
      if (typeof updates.company !== 'undefined') payload.company_name = updates.company
      if (typeof updates.name !== 'undefined') payload.name = updates.name
      if (typeof updates.phone !== 'undefined') payload.phone = updates.phone

      const resp = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}))
        return { success: false, error: err?.error || '업데이트 실패' }
      }
      const data = await resp.json()
      const user = data.user
      setUser({
        id: String(user.id),
        email: user.email,
        name: user.name,
        company: (user as any).company_name,
        phone: user.phone,
        type: 'local',
        createdAt: new Date().toISOString(),
      })
      return { success: true }
    } catch (err) {
      console.error('Failed to update user:', err)
      return { success: false, error: '사용자 정보 업데이트에 실패했습니다.' }
    }
  }

  const changePassword = async (passwordData: { currentPassword: string; newPassword: string }) => {
    try {
      const resp = await fetch('/api/auth/password-change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: passwordData.currentPassword,
          new_password: passwordData.newPassword,
          new_password_confirm: passwordData.newPassword,
        }),
      })
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}))
        return { success: false, error: err?.error || '비밀번호 변경 실패' }
      }
      const data = await resp.json().catch(() => ({}))
      return { success: true, message: data?.message || '비밀번호가 성공적으로 변경되었습니다.' }
    } catch (err) {
      console.error('Failed to change password:', err)
      return { success: false, error: '비밀번호 변경에 실패했습니다.' }
    }
  }

  const deleteAccount = async () => {
    try {
      await AuthService.deleteAccount()
      setUser(null)
      return { success: true }
    } catch (err) {
      console.error('Failed to delete account:', err)
      return { success: false, error: err instanceof Error ? err.message : '회원탈퇴에 실패했습니다.' }
    }
  }

  return {
    user,
    isLoading,
    error,
    isAuthenticated: !!user,
    updateUser,
    changePassword,
    deleteAccount,
  }
}
