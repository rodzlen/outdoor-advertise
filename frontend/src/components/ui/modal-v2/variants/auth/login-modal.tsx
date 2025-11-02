'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '../../core/modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Eye, EyeOff } from 'lucide-react'
import {
  Kakao,
  Naver,
  Google,
  GOOGLE_AUTH_SCOPE,
  useOauthPopupListener,
} from '@toktokhan-dev/react-web'
import { ENV } from '@/configs/env'
import { AuthService } from '@/services/auth.service'
import { userSocialLoginApi } from '@/generated/swagger/UserSocialLogin/UserSocialLogin.query'

const kakao = new Kakao(ENV.KAKAO_CLIENT_ID)
const naver = new Naver(process.env.NEXT_PUBLIC_NAVER_OAUTH_CLIENT_ID)
const google = new Google(ENV.GOOGLE_CLIENT_ID)

interface OauthCallbackState {
  returnUrl: string
  type: 'kakao' | 'naver' | 'google'
}

export interface OauthCallback {
  code: string
  state: OauthCallbackState
}

// Zod 스키마 정의
const loginSchema = z.object({
  email: z
    .string()
    .min(1, '아이디(이메일)를 입력해 주세요.')
    .email('올바른 형식의 이메일 주소를 입력해 주세요.'),
  password: z.string().min(1, '비밀번호를 입력해 주세요.').min(8, '8자 이상 입력해 주세요.'),
  rememberMe: z.boolean(),
})

type LoginFormData = z.infer<typeof loginSchema>

interface LoginModalProps {
  isOpen: boolean
  onClose: () => void
  onSwitchToSignup?: () => void
  onSuccess?: () => void
}

export function LoginModal({ isOpen, onClose, onSwitchToSignup, onSuccess }: LoginModalProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    watch,
    setValue,
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onChange',
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  })

  const password = watch('password')

  // 소셜 로그인 팝업 리스너
  useOauthPopupListener<OauthCallbackState>({
    onSuccess: async (res) => {
      console.log('소셜 로그인 성공:', res)

      if (!res?.code || !res?.state) {
        setServerError('소셜 로그인 데이터가 올바르지 않습니다.')
        return
      }

      const { code, state } = res
      const socialType = state.type

      try {
        // 카카오 로그인만 우선 처리
        if (socialType === 'kakao') {
          const response = await userSocialLoginApi.v1UsersAuthKakaoCallbackRetrieve({
            query: {
              code,
              state: JSON.stringify(state)
            }
          })

          // 토큰을 쿠키에 저장
          if (response?.tokens?.access) {
            document.cookie = `access_token=${response.tokens.access}; path=/; max-age=${60 * 60 * 24}; SameSite=Lax`
            document.cookie = `refresh_token=${response.tokens.refresh}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`
          }

          // localStorage에 사용자 정보 저장
          if (response?.user) {
            localStorage.setItem('isAuthenticated', 'true')
            localStorage.setItem('userName', response.user.name)
            localStorage.setItem('socialLoginType', 'kakao')
          }

          onClose()
          
          if (onSuccess) {
            onSuccess()
          } else {
            window.location.reload()
          }
        } else if (socialType === 'naver') {
          // 네이버 로그인 처리
          const response = await userSocialLoginApi.v1UsersAuthNaverCallbackRetrieve()
          
          // 토큰을 쿠키에 저장
          if (response?.tokens?.access) {
            document.cookie = `access_token=${response.tokens.access}; path=/; max-age=${60 * 60 * 24}; SameSite=Lax`
            document.cookie = `refresh_token=${response.tokens.refresh}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`
          }

          // localStorage에 사용자 정보 저장
          if (response?.user) {
            localStorage.setItem('isAuthenticated', 'true')
            localStorage.setItem('userName', response.user.name)
            localStorage.setItem('socialLoginType', 'naver')
          }

          onClose()
          
          if (onSuccess) {
            onSuccess()
          } else {
            window.location.reload()
          }
        } else {
          // 구글 등 다른 소셜 로그인은 임시 처리
          localStorage.setItem('isAuthenticated', 'true')
          localStorage.setItem('socialLoginType', socialType)
          
          if (onSuccess) {
            onSuccess()
          } else {
            window.location.reload()
          }
        }
      } catch (error) {
        console.error('소셜 로그인 처리 오류:', error)
        setServerError('소셜 로그인 처리 중 오류가 발생했습니다.')
      }
    },
    onFail: () => {
      console.error('소셜 로그인 실패')
      setServerError('소셜 로그인에 실패했습니다.')
    },
  })

  // 소셜 로그인 핸들러
  const handleSocialLogin = (type: 'kakao' | 'naver' | 'google') => {
    if (type === 'naver') {
      // 네이버는 백엔드 방식: Start API 호출
      userSocialLoginApi.v1UsersAuthNaverRetrieve()
        .then(startResponse => {
          if (startResponse?.auth_url) {
            // auth_url로 팝업 열기
            const popup = window.open(
              startResponse.auth_url,
              'naver-login',
              'width=500,height=600,scrollbars=yes,resizable=yes'
            )
            
            // 팝업 모니터링
            const checkClosed = setInterval(() => {
              if (popup?.closed) {
                clearInterval(checkClosed)
                // 팝업이 닫히면 로그인 완료 여부 확인
                setTimeout(() => {
                  window.location.reload()
                }, 500)
              }
            }, 1000)
          }
        })
        .catch(error => {
          console.error('네이버 로그인 시작 오류:', error)
          setServerError('소셜 로그인을 시작할 수 없습니다.')
        })
    } else if (type === 'kakao') {
      // 카카오도 백엔드 방식: Start API 호출
      userSocialLoginApi.v1UsersAuthKakaoRetrieve()
        .then(startResponse => {
          if (startResponse?.auth_url) {
            // auth_url로 팝업 열기
            const popup = window.open(
              startResponse.auth_url,
              'kakao-login',
              'width=500,height=600,scrollbars=yes,resizable=yes'
            )
            
            // 팝업 모니터링
            const checkClosed = setInterval(() => {
              if (popup?.closed) {
                clearInterval(checkClosed)
                // 팝업이 닫히면 로그인 완료 여부 확인
                setTimeout(() => {
                  window.location.reload()
                }, 500)
              }
            }, 1000)
          }
        })
        .catch(error => {
          console.error('카카오 로그인 시작 오류:', error)
          setServerError('소셜 로그인을 시작할 수 없습니다.')
        })
    } else {
      // 구글은 기존 방식
      const providers = { kakao, naver, google }
      const provider = providers[type]

      const redirectUris = {
        kakao: ENV.KAKAO_REDIRECT_URI,
        naver: ENV.NAVER_REDIRECT_URI,
        google: ENV.GOOGLE_REDIRECT_URI,
      }

      provider.loginToPopup({
        redirect_uri: redirectUris[type],
        ...(type === 'google' && {
          scope: [GOOGLE_AUTH_SCOPE.email, GOOGLE_AUTH_SCOPE.profile],
        }),
        state: {
          returnUrl: window.location.pathname,
          type,
        },
      })
    }
  }

  const onSubmit = async (data: LoginFormData) => {
    setIsSubmitting(true)
    setServerError(null)

    try {
      await AuthService.login({ email: data.email, password: data.password })

      // 모달 닫기
      onClose()

      // 토큰이 쿠키에 설정될 시간을 주고 (100ms),
      // useAuth의 폴링이 감지하도록 기다림
      await new Promise((resolve) => setTimeout(resolve, 100))

      // 콜백 호출 (있는 경우)
      if (onSuccess) {
        onSuccess()
      }
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message || '로그인에 실패했습니다.'
      setServerError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="md"
      closeOnOverlayClick={!isSubmitting}
      closeOnEsc={!isSubmitting}
    >
      <Modal.Header>옥외광고</Modal.Header>

      <Modal.Body>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-4">
            <div>
              <Label
                htmlFor="email"
                className="mb-2 block text-base font-semibold text-neutral-800"
              >
                아이디(이메일)
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="아이디(이메일) 입력"
                {...register('email')}
                className={`h-14 rounded-lg px-4 text-base placeholder:text-neutral-400 ${
                  errors.email
                    ? 'border-error focus:border-error focus:ring-[#dc0000]'
                    : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                }`}
              />
              {errors.email && (
                <p className="text-error mt-2 px-1 text-[13px]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <Label
                htmlFor="password"
                className="mb-2 block text-base font-semibold text-neutral-800"
              >
                비밀번호
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="비밀번호 입력"
                  {...register('password')}
                  className={`h-14 rounded-lg px-4 pr-12 text-base placeholder:text-neutral-400 ${
                    errors.password
                      ? 'border-error focus:border-error focus:ring-[#dc0000]'
                      : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                  }`}
                />
                {password && password.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute top-[28px] right-4 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                )}
                {errors.password && (
                  <p className="text-error mt-2 px-1 text-[13px]">{errors.password.message}</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="remember"
                  onCheckedChange={(checked) => setValue('rememberMe', checked as boolean)}
                  className="h-5 w-5 rounded border-neutral-200 data-[state=checked]:border-neutral-800 data-[state=checked]:bg-neutral-800"
                />
                <label
                  htmlFor="remember"
                  className="cursor-pointer text-sm font-normal text-neutral-600"
                >
                  자동로그인
                </label>
              </div>
              <Link href="#" className="text-sm text-neutral-600 underline underline-offset-2">
                비밀번호 재설정
              </Link>
            </div>
          </div>

          {serverError && (
            <div className="border-error text-error rounded border bg-red-50 px-4 py-3 text-sm">
              {serverError}
            </div>
          )}

          <div className="space-y-3">
            <Button
              type="submit"
              disabled={!isValid || isSubmitting}
              className={`h-12 w-full rounded-lg text-[16px] font-semibold transition-colors ${
                isValid && !isSubmitting
                  ? 'bg-brand-primary hover:bg-brand-primary-dark active:bg-brand-primary-dark text-white'
                  : 'cursor-not-allowed bg-neutral-100 text-neutral-400'
              }`}
            >
              {isSubmitting ? '로그인 중...' : '로그인'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onSwitchToSignup}
              className="hover:bg-brand-primary h-12 w-full rounded-lg border-neutral-800 text-[16px] font-semibold text-neutral-800 hover:text-white"
            >
              회원가입
            </Button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-neutral-100" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-2.5 text-[13px] text-neutral-400">간편 로그인</span>
            </div>
          </div>

          <div className="!mt-10 flex justify-center gap-5">
            <button
              type="button"
              onClick={() => handleSocialLogin('kakao')}
              className="relative h-12 w-12 overflow-hidden rounded-full transition-opacity hover:opacity-80"
            >
              <Image
                src="/image/kakaotalk-login.svg"
                alt="카카오 로그인"
                fill
                className="object-cover"
              />
            </button>
            <button
              type="button"
              onClick={() => handleSocialLogin('google')}
              className="relative h-12 w-12 overflow-hidden rounded-full transition-opacity hover:opacity-80"
            >
              <Image
                src="/image/google-login.svg"
                alt="구글 로그인"
                fill
                className="object-cover"
              />
            </button>
            <button
              type="button"
              onClick={() => handleSocialLogin('naver')}
              className="relative h-12 w-12 overflow-hidden rounded-full transition-opacity hover:opacity-80"
            >
              <Image
                src="/image/naver-login.svg"
                alt="네이버 로그인"
                fill
                className="object-cover"
              />
            </button>
          </div>
        </form>
      </Modal.Body>
    </Modal>
  )
}
