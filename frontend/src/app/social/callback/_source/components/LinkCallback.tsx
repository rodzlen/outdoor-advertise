'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { userSocialLoginApi } from '@/generated/swagger/UserSocialLogin/UserSocialLogin.query'
import { useAuthModal } from '@/components/ui/modal-v2/hooks/use-auth-modal'
import { useNotification } from '@/app/(admin)/admin/_components/notification'

export const LinkCallback = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { openAdditionalInfoModal } = useAuthModal()
  const { addNotification } = useNotification()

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

        console.log('사용자 정보:', response?.user)

        // 소셜 로그인 성공 알림
        const socialTypeKorean = socialType === 'kakao' ? '카카오' : 
                                socialType === 'naver' ? '네이버' : 
                                socialType === 'google' ? '구글' : '소셜'
        
        addNotification({
          type: 'success',
          title: '로그인 성공',
          message: `${socialTypeKorean} 로그인이 완료되었습니다!`
        })

        setIsLoading(false)
        
        // 메인 페이지로 이동 (추가 정보 모달은 홈페이지에서 사용자 데이터 기반으로 표시)
        console.log('메인 페이지로 이동합니다.')
        router.push('/')

      } catch (error: any) {
        console.error('콜백 처리 오류:', error)
        
        // 400 에러이지만 실제로는 성공했을 수 있으므로 쿠키 확인
        const accessToken = document.cookie.split(';').find(c => c.trim().startsWith('access_token='))
        if (accessToken) {
          console.log('쿠키에서 토큰 발견됨, 로그인 성공으로 처리')
          
          // catch 블록에서 socialType 다시 가져오기
          const errorCaseSocialType = localStorage.getItem('socialLoginProvider') as 'kakao' | 'naver' | 'google'
          
          localStorage.setItem('isAuthenticated', 'true')
          localStorage.setItem('socialLoginType', errorCaseSocialType || 'unknown')
          localStorage.setItem('userName', '소셜 로그인 사용자')
          localStorage.removeItem('socialLoginProvider')
          
          // 소셜 로그인 성공 알림 (에러 케이스지만 토큰이 있으므로 성공)
          const socialTypeKorean = errorCaseSocialType === 'kakao' ? '카카오' : 
                                  errorCaseSocialType === 'naver' ? '네이버' : 
                                  errorCaseSocialType === 'google' ? '구글' : '소셜'
          
          addNotification({
            type: 'success',
            title: '로그인 성공',
            message: `${socialTypeKorean} 로그인이 완료되었습니다!`
          })
          
          setIsLoading(false)
          
          // 메인 페이지로 이동 (추가 정보 모달은 홈페이지에서 사용자 데이터 기반으로 표시)
          console.log('에러 케이스이지만 토큰이 있으므로 메인 페이지로 이동')
          router.push('/')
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
