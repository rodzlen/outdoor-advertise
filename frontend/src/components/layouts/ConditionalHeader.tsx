'use client'

import { usePathname } from 'next/navigation'
import Header from './Header'

export default function ConditionalHeader() {
  const pathname = usePathname()

  // 위자드 페이지 경로들에서는 Header를 렌더링하지 않음
  const isWizardPage = pathname?.startsWith('/campaign/enterprise') || pathname?.startsWith('/campaign/local')

  if (isWizardPage) {
    return null
  }

  return <Header />
}