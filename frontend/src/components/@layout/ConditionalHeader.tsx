'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import Header from './Header'
import { useAuth } from '@/hooks/use-auth'

export default function ConditionalHeader() {
  const pathname = usePathname()
  const { isAuthenticated, user } = useAuth()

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

  return <Header isAuthenticated={isAuthenticated} userName={user?.name} />
}
