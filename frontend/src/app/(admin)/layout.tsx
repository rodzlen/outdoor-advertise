'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface AdminLayoutProps {
  children: React.ReactNode
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter()

  useEffect(() => {
    // 관리자 세션 체크 (localStorage 사용)
    const isAuthenticated = localStorage.getItem('isAuthenticated')
    const isAdmin = localStorage.getItem('isAdmin')

    // 인증되지 않았거나 관리자가 아닌 경우 로그인 페이지로 리다이렉트
    if (isAuthenticated !== 'true' || isAdmin !== 'true') {
      router.push('/login')
    }
  }, [router])

  return <>{children}</>
}