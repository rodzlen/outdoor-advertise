/**
 * MSW Server Setup
 * Node.js 환경(서버 사이드)에서 API 요청을 가로챔
 */

import { setupServer } from 'msw/node'
import { handlers } from './handlers'

/**
 * Server에서 실행되는 MSW Server
 * Node.js 환경에서 fetch/axios 요청을 가로채서 mock 응답 제공
 */
export const server = setupServer(...handlers)

/**
 * MSW Server 시작 함수
 * Next.js의 instrumentation.ts에서 호출됨
 */
export function startMockServer() {
  if (process.env.NODE_ENV === 'development') {
    server.listen({
      onUnhandledRequest: 'bypass', // 핸들러가 없는 요청은 실제 API로 전달
    })
    console.log('🚀 [MSW] Mock Server started (Node.js)')
  }
}
