/**
 * Next.js Instrumentation Hook
 * 서버 사이드에서 MSW를 초기화하는 진입점
 *
 * @see https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */

export async function register() {
  // 서버 환경에서만 실행
  if (typeof window === 'undefined') {
    if (process.env.NODE_ENV === 'development') {
      const { startMockServer } = await import('./src/mocks/server')
      startMockServer()
    }
  }
}
