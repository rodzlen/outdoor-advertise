'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { userSocialLoginApi } from '@/generated/swagger/UserSocialLogin/UserSocialLogin.query'

export const LinkCallback = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const code = searchParams.get('code')
        const state = searchParams.get('state')
        const error = searchParams.get('error')

        if (error) {
          console.error('OAuth 에러:', error)
          setError('소셜 로그인이 취소되었거나 실패했습니다.')
          setIsLoading(false)
          return
        }

        if (!code) {
          setError('인증 코드가 없습니다.')
          setIsLoading(false)
          return
        }

        console.log('콜백 파라미터:', { code, state })

        // localStorage에서 어떤 소셜 로그인인지 확인
        const socialType = localStorage.getItem('socialLoginProvider') as 'kakao' | 'naver' | 'google'

        if (!socialType) {
          setError('소셜 로그인 타입을 확인할 수 없습니다.')
          setIsLoading(false)
          return
        }

        console.log('감지된 소셜 타입:', socialType)

        // 해당 소셜 서비스의 콜백 API 호출
        let response
        if (socialType === 'kakao') {
          console.log('카카오 콜백 API 호출 - 파라미터:', { code, state })
          response = await userSocialLoginApi.v1UsersAuthKakaoCallbackRetrieve({
            query: { code, state: state || '' }
          })
        } else if (socialType === 'naver') {
          console.log('네이버 콜백 API 호출 - 파라미터:', { code, state })
          response = await userSocialLoginApi.v1UsersAuthNaverCallbackRetrieve({
            query: { code, state: state || '' }
          })
        } else if (socialType === 'google') {
          console.log('구글 콜백 API 호출 - 파라미터:', { code, state })
          response = await userSocialLoginApi.v1UsersAuthGoogleCallbackRetrieve({
            query: { code, state: state || '' }
          })
        }

        console.log('콜백 응답:', response)

        // 토큰을 쿠키에 저장
        if (response?.tokens?.access) {
          document.cookie = `access_token=${response.tokens.access}; path=/; max-age=${60 * 60 * 24}; SameSite=Lax`
          document.cookie = `refresh_token=${response.tokens.refresh}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`
        }

        // localStorage에 사용자 정보 저장
        if (response?.user) {
          localStorage.setItem('isAuthenticated', 'true')
          localStorage.setItem('userName', response.user.name || '')
          localStorage.setItem('socialLoginType', socialType)
        }

        // 임시 저장된 provider 정보 제거
        localStorage.removeItem('socialLoginProvider')

        // 로그인 성공 후 메인 페이지로 이동
        setIsLoading(false)
        setTimeout(() => {
          router.push('/')
        }, 1000)

      } catch (error: any) {
        console.error('콜백 처리 오류:', error)
        
        // 400 에러이지만 실제로는 성공했을 수 있으므로 쿠키 확인
        const accessToken = document.cookie.split(';').find(c => c.trim().startsWith('access_token='))
        if (accessToken) {
          console.log('쿠키에서 토큰 발견됨, 로그인 성공으로 처리')
          const socialType = localStorage.getItem('socialLoginProvider')
          localStorage.setItem('isAuthenticated', 'true')
          localStorage.setItem('socialLoginType', socialType || 'unknown')
          localStorage.setItem('userName', '소셜 로그인 사용자')
          localStorage.removeItem('socialLoginProvider')
          
          setIsLoading(false)
          setTimeout(() => {
            router.push('/')
          }, 1000)
          return
        }
        
        setError('로그인 처리 중 오류가 발생했습니다.')
        setIsLoading(false)
      }
    }

    handleCallback()
  }, [searchParams, router])

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="text-gray-600">로그인 처리 중...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <p className="mb-4 text-red-600">{error}</p>
          <button
            onClick={() => router.push('/')}
            className="rounded bg-primary px-6 py-3 text-white hover:bg-primary/90"
          >
            메인으로 이동
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <p className="mb-4 text-green-600">로그인 성공!</p>
        <button
          onClick={() => router.push('/')}
          className="rounded bg-primary px-6 py-3 text-white hover:bg-primary/90"
        >
          메인으로 이동
        </button>
      </div>
    </div>
  )
}
