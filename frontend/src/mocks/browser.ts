/**
 * MSW Browser Setup
 * 브라우저 환경에서 Service Worker를 통해 API 요청을 가로챔
 */

import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

/**
 * Browser에서 실행되는 MSW Worker
 * Service Worker를 통해 네트워크 요청을 가로채서 mock 응답 제공
 */
export const worker = setupWorker(...handlers)

/**
 * MSW Worker 시작 함수
 * 개발 환경에서만 실행되도록 설정
 */
export async function startMockServiceWorker() {
  if (typeof window === 'undefined') {
    // 서버 사이드에서는 실행하지 않음
    return
  }

  if (process.env.NODE_ENV === 'development') {
    try {
      await worker.start({
        onUnhandledRequest: 'bypass', // 핸들러가 없는 요청은 실제 API로 전달
        quiet: false, // 콘솔에 MSW 로그 출력
      })
      console.log('🚀 [MSW] Mock Service Worker started')
    } catch (error) {
      console.error('❌ [MSW] Failed to start Mock Service Worker:', error)
    }
  }
}
