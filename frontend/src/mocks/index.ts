/**
 * MSW Main Entry Point
 * 환경에 따라 적절한 MSW 설정을 export
 */

export { handlers } from './handlers'

// 브라우저 환경에서만 worker export
export const getBrowserWorker = async () => {
  if (typeof window !== 'undefined') {
    const { worker } = await import('./browser')
    return worker
  }
  return null
}

// 서버 환경에서만 server export
export const getServer = async () => {
  if (typeof window === 'undefined') {
    const { server } = await import('./server')
    return server
  }
  return null
}
