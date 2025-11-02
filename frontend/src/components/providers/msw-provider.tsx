'use client'

/**
 * MSW Provider Component
 * 클라이언트 사이드에서 MSW Service Worker를 초기화하는 Provider
 */

import { useEffect, useState } from 'react'

export function MSWProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    async function initMSW() {
      const apiMode = process.env.NEXT_PUBLIC_API_MODE
      const shouldUseMock = process.env.NODE_ENV === 'development' && apiMode === 'mock'
      if (shouldUseMock) {
        try {
          const { startMockServiceWorker } = await import('@/mocks/browser')
          await startMockServiceWorker()
          setIsReady(true)
        } catch (error) {
          console.error('Failed to initialize MSW:', error)
          setIsReady(true) // 에러가 나도 앱은 실행되도록
        }
      } else {
        setIsReady(true)
      }
    }

    initMSW()
  }, [])

  if (!isReady) {
    // MSW 초기화 중에는 로딩 표시 (선택사항)
    return null
  }

  return <>{children}</>
}
