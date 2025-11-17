import axios from 'axios'

// axios 인스턴스 생성
const instance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  timeout: 60000, // AI 캠페인 생성을 위해 60초로 증가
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

// 쿠키 저장 헬퍼 함수
function setCookie(name: string, value: string, maxAge: number) {
  if (typeof document === 'undefined') return
  document.cookie = `${name}=${value}; path=/; max-age=${maxAge}; SameSite=Lax`
}

// 쿠키 삭제 헬퍼 함수
function deleteCookie(name: string) {
  if (typeof document === 'undefined') return
  document.cookie = `${name}=; path=/; max-age=0`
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
            `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/users/auth/refresh/`,
            { refresh: refreshToken }
          )

          const newAccessToken = response.data?.access
          const newRefreshToken = response.data?.refresh
          
          if (newAccessToken) {
            // 새로운 토큰들을 쿠키에 저장
            setCookie('access_token', newAccessToken, 60 * 60 * 24) // 24시간
            if (newRefreshToken) {
              setCookie('refresh_token', newRefreshToken, 60 * 60 * 24 * 7) // 7일
            }
            
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
            return instance(originalRequest)
          }
        } catch (refreshError) {
          // 토큰들 삭제
          deleteCookie('access_token')
          deleteCookie('refresh_token')
          
          // localStorage도 클리어
          if (typeof window !== 'undefined') {
            localStorage.removeItem('isAuthenticated')
            localStorage.removeItem('userName')
            localStorage.removeItem('isAdmin')
            window.location.href = '/'
          }
          return Promise.reject(refreshError)
        }
      }

      // refresh token이 없는 경우도 토큰 클리어 후 리다이렉트
      deleteCookie('access_token')
      deleteCookie('refresh_token')
      
      if (typeof window !== 'undefined') {
        localStorage.removeItem('isAuthenticated')
        localStorage.removeItem('userName')
        localStorage.removeItem('isAdmin')
        window.location.href = '/'
      }
    }

    return Promise.reject(error)
  }
)

export default instance