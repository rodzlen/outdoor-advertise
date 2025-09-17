'use client'

import { usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'
import Header from './Header'

export default function ConditionalHeader() {
  const pathname = usePathname()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userName, setUserName] = useState<string | undefined>()

  useEffect(() => {
    // 인증 상태 확인
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me')
        if (response.ok) {
          const data = await response.json()
          setIsAuthenticated(true)
          setUserName(data.user.name)
        } else {
          setIsAuthenticated(false)
          setUserName(undefined)
        }
      } catch (error) {
        console.error('Auth check error:', error)
        setIsAuthenticated(false)
        setUserName(undefined)
      }
    }

    checkAuth()
  }, [])

  // 위자드 페이지 경로들에서는 Header를 렌더링하지 않음
  const isWizardPage = pathname?.startsWith('/campaign/enterprise') || pathname?.startsWith('/campaign/local')

  if (isWizardPage) {
    return null
  }

  return <Header isAuthenticated={isAuthenticated} userName={userName} />
}