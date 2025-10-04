'use client'

import { usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import Header from './Header'

export default function ConditionalHeader() {
  const pathname = usePathname()

  // 초기값은 false로 설정 (로그아웃 상태가 기본)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [userName, setUserName] = useState<string | undefined>()

  // 클라이언트 사이드에서만 localStorage 확인
  useEffect(() => {
    // localStorage에서 캐시된 값 먼저 확인 (빠른 적용)
    const cachedAuth = localStorage.getItem('isAuthenticated')
    const cachedUserName = localStorage.getItem('userName')

    if (cachedAuth === 'true' && cachedUserName) {
      // 캐시가 있으면 즉시 적용
      setIsAuthenticated(true)
      setUserName(cachedUserName)
    }

    // 인증 상태 확인 (항상 실행하여 최신 상태 유지)
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me')
        if (response.ok) {
          const data = await response.json()
          setIsAuthenticated(true)
          setUserName(data.user.name)
          // localStorage에 저장
          localStorage.setItem('isAuthenticated', 'true')
          localStorage.setItem('userName', data.user.name)
        } else {
          setIsAuthenticated(false)
          setUserName(undefined)
          // localStorage에서 제거
          localStorage.removeItem('isAuthenticated')
          localStorage.removeItem('userName')
        }
      } catch (error) {
        console.error('Auth check error:', error)
        setIsAuthenticated(false)
        setUserName(undefined)
        localStorage.removeItem('isAuthenticated')
        localStorage.removeItem('userName')
      }
    }

    checkAuth()
  }, [])

  // 위자드 페이지 경로들에서는 로고만 표시
  const isWizardPage = pathname?.startsWith('/campaign/enterprise') || pathname?.startsWith('/campaign/local')

  if (isWizardPage) {
    return (
      <div className="fixed top-6 left-8 lg:left-20 z-50">
        <Link
          href="/"
          className="flex items-center"
        >
          <span className="text-2xl font-bold text-neutral-800">adrover</span>
        </Link>
      </div>
    )
  }

  // 항상 Header를 표시 (초기값은 false, localStorage/API 확인 후 업데이트)
  return <Header isAuthenticated={isAuthenticated} userName={userName} />
}