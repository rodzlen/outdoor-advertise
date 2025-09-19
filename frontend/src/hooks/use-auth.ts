'use client'

import { useState, useEffect } from 'react'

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
        const response = await fetch('/api/auth/me')

        if (response.ok) {
          const data = await response.json()
          setUser(data.user)
        } else {
          setUser(null)
        }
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
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      })

      if (response.ok) {
        const data = await response.json()
        setUser(data.user)
        return { success: true }
      } else {
        const error = await response.json()
        return { success: false, error: error.message || error.error }
      }
    } catch (err) {
      console.error('Failed to update user:', err)
      return { success: false, error: '사용자 정보 업데이트에 실패했습니다.' }
    }
  }

  const changePassword = async (passwordData: { currentPassword: string; newPassword: string }) => {
    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(passwordData),
      })

      if (response.ok) {
        const data = await response.json()
        return { success: true, message: data.message }
      } else {
        const error = await response.json()
        return { success: false, error: error.error }
      }
    } catch (err) {
      console.error('Failed to change password:', err)
      return { success: false, error: '비밀번호 변경에 실패했습니다.' }
    }
  }

  return {
    user,
    isLoading,
    error,
    isAuthenticated: !!user,
    updateUser,
    changePassword,
  }
}