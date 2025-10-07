'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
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

const kakao = new Kakao(ENV.KAKAO_CLIENT_ID)
const naver = new Naver(ENV.NAVER_CLIENT_ID)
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
  password: z
    .string()
    .min(1, '비밀번호를 입력해 주세요.')
    .min(8, '8자 이상 입력해 주세요.'),
  rememberMe: z.boolean(),
})

type LoginFormData = z.infer<typeof loginSchema>

interface LoginModalProps {
  isOpen: boolean
  onClose: () => void
  onSwitchToSignup?: () => void
  onSuccess?: () => void
}

export default function LoginModal({ isOpen, onClose, onSwitchToSignup, onSuccess }: LoginModalProps) {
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
        // TODO: 백엔드 API 호출하여 토큰 저장
        // const response = await fetch('/api/auth/social', {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify({
        //     code,
        //     type: socialType,
        //   }),
        // })
        // const data = await response.json()

        // 임시: localStorage에 저장
        localStorage.setItem('isAuthenticated', 'true')
        localStorage.setItem('socialLoginType', socialType)

        if (onSuccess) {
          onSuccess()
        } else {
          window.location.reload()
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
    const providers = { kakao, naver, google }
    const provider = providers[type]

    provider.loginToPopup({
      redirect_uri: `${window.origin}/social/callback`,
      ...(type === 'google' && {
        scope: [GOOGLE_AUTH_SCOPE.email, GOOGLE_AUTH_SCOPE.profile],
      }),
      state: {
        returnUrl: window.location.pathname,
        type,
      },
    })
  }

  const onSubmit = async (data: LoginFormData) => {
    setIsSubmitting(true)
    setServerError(null)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
        }),
      })

      const responseData = await response.json()

      if (response.ok) {
        // 로그인 성공
        console.log('로그인 성공:', responseData.user)

        // localStorage에 인증 정보 저장
        localStorage.setItem('isAuthenticated', 'true')
        localStorage.setItem('userName', responseData.user.name)

        // 관리자 계정인 경우 관리자 페이지로 리다이렉트
        if (responseData.redirectTo === '/admin/media') {
          window.location.href = '/admin/media'
          return
        }

        // 일반 사용자 - onSuccess 콜백 호출 (있는 경우)
        if (onSuccess) {
          onSuccess()
        } else {
          // 페이지 새로고침하여 인증 상태 업데이트
          window.location.reload()
        }
      } else {
        // 로그인 실패
        setServerError(responseData.error || '로그인에 실패했습니다.')
      }
    } catch (error) {
      console.error('로그인 오류:', error)
      setServerError('로그인 처리 중 오류가 발생했습니다.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] p-0 gap-0 rounded-[40px] border-0">
        <div className="relative bg-white rounded-[40px] p-6">
          <DialogTitle className="text-2xl font-semibold text-center text-neutral-800 mt-0 mb-10">
            옥외광고
          </DialogTitle>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-10">
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-base font-semibold text-neutral-800">
                  아이디(이메일)
                </Label>
                <div className="relative">
                  <Input
                    id="email"
                    type="email"
                    placeholder="아이디(이메일) 입력"
                    {...register('email')}
                    className={`h-14 px-4 text-base placeholder:text-neutral-400 ${
                      errors.email
                        ? 'border-error focus:border-error focus:ring-[#dc0000]'
                        : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                    }`}
                  />
                  {errors.email && (
                    <p className="mt-2 px-1 text-[13px] text-error">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-base font-semibold text-neutral-800">
                  비밀번호
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="비밀번호 입력"
                    {...register('password')}
                    className={`h-14 px-4 pr-12 text-base placeholder:text-neutral-400 ${
                      errors.password
                        ? 'border-error focus:border-error focus:ring-[#dc0000]'
                        : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                    }`}
                  />
                  {password && password.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-[28px] -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  )}
                  {errors.password && (
                    <p className="mt-2 px-1 text-[13px] text-error">
                      {errors.password.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="remember"
                    onCheckedChange={(checked) => setValue('rememberMe', checked as boolean)}
                    className="h-5 w-5 rounded border-neutral-200 data-[state=checked]:bg-neutral-800 data-[state=checked]:border-neutral-800"
                  />
                  <label
                    htmlFor="remember"
                    className="text-sm font-normal text-neutral-600 cursor-pointer"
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
              <div className="bg-red-50 border border-error text-error px-4 py-3 rounded text-sm">
                {serverError}
              </div>
            )}

            <div className="space-y-3">
              <Button
                type="submit"
                disabled={!isValid || isSubmitting}
                className={`w-full h-12 text-sm font-semibold ${
                  isValid && !isSubmitting
                    ? 'bg-neutral-800 hover:bg-neutral-900 text-white'
                    : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                }`}
              >
                {isSubmitting ? '로그인 중...' : '로그인'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onSwitchToSignup}
                className="w-full h-12 text-sm font-semibold border-neutral-800 text-neutral-800 hover:bg-gray-50"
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

            <div className="flex justify-center gap-5">
              <button
                type="button"
                onClick={() => handleSocialLogin('kakao')}
                className="relative w-12 h-12 rounded-full overflow-hidden hover:opacity-80 transition-opacity"
              >
                <Image src="/image/kakaotalk-login.svg" alt="카카오 로그인" fill className="object-cover" />
              </button>
              <button
                type="button"
                onClick={() => handleSocialLogin('google')}
                className="relative w-12 h-12 rounded-full overflow-hidden hover:opacity-80 transition-opacity"
              >
                <Image src="/image/google-login.svg" alt="구글 로그인" fill className="object-cover" />
              </button>
              <button
                type="button"
                onClick={() => handleSocialLogin('naver')}
                className="relative w-12 h-12 rounded-full overflow-hidden hover:opacity-80 transition-opacity"
              >
                <Image src="/image/naver-login.svg" alt="네이버 로그인" fill className="object-cover" />
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}