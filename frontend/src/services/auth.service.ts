import { userUserApi } from '@/generated/swagger/UserUser/UserUser.query'

type LoginParams = { email: string; password: string }

/**
 * 쿠키 설정 헬퍼 함수
 */
function setCookie(name: string, value: string, maxAge: number) {
  if (typeof document === 'undefined') return
  document.cookie = `${name}=${value}; path=/; max-age=${maxAge}; SameSite=Lax`
}

/**
 * AuthService - 자동 생성된 Swagger API를 래핑한 인증 서비스
 *
 * @deprecated 직접 사용보다는 useAuth hook 사용 권장
 */
export const AuthService = {
  async login({ email, password }: LoginParams) {
    try {
      // ⭐ Swagger API는 이미 response.data를 반환함 (HttpClient:148)
      const data = await userUserApi.v1UsersAuthLoginCreate({
        data: { email, password },
      })

      // 토큰을 쿠키에 저장
      // 백엔드 응답 구조: { tokens: { access, refresh }, user: { ... } }
      if (data?.tokens?.access) {
        setCookie('access_token', data.tokens.access, 60 * 60 * 24) // 24시간 (백엔드 설정과 동일)
      }
      if (data?.tokens?.refresh) {
        setCookie('refresh_token', data.tokens.refresh, 60 * 60 * 24 * 7) // 7일 (백엔드 설정과 동일)
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('isAuthenticated', 'true')
        if (data?.user?.name) localStorage.setItem('userName', data.user.name)
        
        // Admin role 체크 및 저장
        if (data?.user?.role === 'admin') {
          localStorage.setItem('isAdmin', 'true')
        }
      }

      return { user: data?.user }
    } catch (error: any) {
      const errorMessage = error?.response?.data?.non_field_errors?.[0] 
        || error?.response?.data?.message 
        || error?.message 
        || '로그인에 실패했습니다.'
      throw new Error(errorMessage)
    }
  },

  async me() {
    try {
      // ⭐ Swagger API는 이미 response.data를 반환함
      const data = await userUserApi.v1UsersMeRetrieve()
      return data
    } catch (error) {
      throw new Error('인증 정보를 확인할 수 없습니다.')
    }
  },

  async logout() {
    // 쿠키 삭제
    if (typeof document !== 'undefined') {
      document.cookie = 'access_token=; path=/; max-age=0'
      document.cookie = 'refresh_token=; path=/; max-age=0'
    }

    if (typeof window !== 'undefined') {
      localStorage.removeItem('isAuthenticated')
      localStorage.removeItem('userName')
      localStorage.removeItem('isAdmin')
      localStorage.removeItem('socialLoginType')
      localStorage.removeItem('socialLoginProvider')
    }
  },
}
