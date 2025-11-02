import axios from 'axios'

// axios 인스턴스 생성
const instance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // 쿠키 전송 활성화
})

// 쿠키에서 토큰 가져오기 헬퍼 함수
function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) return parts.pop()?.split(';').shift() || null
  return null
}

// 요청 인터셉터
instance.interceptors.request.use(
  (config) => {
    // 쿠키에서 access_token 가져오기
    const token = getCookie('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 응답 인터셉터
instance.interceptors.response.use(
  (response) => {
    return response
  },
  async (error) => {
    const originalRequest = error.config

    // 401 에러 처리 (인증 만료)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      // refresh token으로 재시도
      const refreshToken = getCookie('refresh_token')
      if (refreshToken) {
        try {
          const response = await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/users/auth/token/refresh/`,
            { refresh: refreshToken }
          )

          const newAccessToken = response.data?.access
          if (newAccessToken) {
            // 새 토큰을 쿠키에 저장 (서버에서 처리하는 것이 더 안전)
            // 여기서는 재시도만 수행
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
            return instance(originalRequest)
          }
        } catch (refreshError) {
          // refresh 실패 시 로그인 페이지로 리다이렉트
          if (typeof window !== 'undefined') {
            window.location.href = '/'
          }
          return Promise.reject(refreshError)
        }
      }

      // refresh token이 없으면 로그인 페이지로
      if (typeof window !== 'undefined') {
        window.location.href = '/'
      }
    }

    return Promise.reject(error)
  }
)

export default instance