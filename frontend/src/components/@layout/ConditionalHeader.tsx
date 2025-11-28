'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import Header from './Header'
import { useAuth } from '@/hooks/use-auth'

export default function ConditionalHeader() {
  const pathname = usePathname()
  const { isAuthenticated, user } = useAuth()
  
  // Admin 여부 체크
  const isAdmin = typeof window !== 'undefined' && localStorage.getItem('isAdmin') === 'true'

  // 어드민 페이지에서는 헤더 숨김 (어드민 레이아웃에서 자체 헤더 제공)
  const isAdminPage = pathname?.startsWith('/admin')

  // 위자드 페이지 경로들에서는 로고만 표시
  const isWizardPage = pathname?.startsWith('/campaign/enterprise') || pathname?.startsWith('/campaign/local')

  if (isAdminPage) {
    return null
  }

  if (isWizardPage) {
    return (
      <div className="fixed top-6 left-8 lg:left-20 z-50">
        <Link
          href={isAdmin ? "/admin" : "/"}
          className="flex items-center"
        >
          <span className="text-2xl font-bold text-neutral-800">adrover</span>
        </Link>
      </div>
    )
  }

  return <Header isAuthenticated={isAuthenticated} userName={user?.name} />
}
