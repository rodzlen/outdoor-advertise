'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // 기본 옵션 설정
            staleTime: 60 * 1000, // 1분
            gcTime: 5 * 60 * 1000, // 5분 (구 cacheTime)
            retry: (failureCount, error: any) => {
              // 401, 403, 404 에러는 재시도하지 않음
              if (error?.response?.status === 401) return false
              if (error?.response?.status === 403) return false
              if (error?.response?.status === 404) return false
              // 다른 에러는 1번만 재시도
              return failureCount < 1
            },
            refetchOnWindowFocus: false, // 윈도우 포커스 시 자동 리페치 비활성화
            refetchOnMount: false, // 마운트 시 자동 리페치 비활성화
            refetchOnReconnect: false, // 재연결 시 자동 리페치 비활성화
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}

// DevTools가 필요한 경우:
// pnpm add -D @tanstack/react-query-devtools
// 위 명령어로 설치 후 아래 코드 추가:
// import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
// {process.env.NODE_ENV === 'development' && <ReactQueryDevtools initialIsOpen={false} />}
