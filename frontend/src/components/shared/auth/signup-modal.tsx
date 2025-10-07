'use client'

import { useState } from 'react'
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

// Zod 스키마 정의
const signupSchema = z.object({
  company: z
    .string()
    .min(1, '회사명을 입력해 주세요.')
    .min(2, '회사명은 2자 이상 입력해 주세요.')
    .max(50, '회사명은 50자 이하로 입력해 주세요.'),
  email: z
    .string()
    .min(1, '아이디(이메일)를 입력해 주세요.')
    .email('올바른 형식의 이메일 주소를 입력해 주세요.'),
  phone: z
    .string()
    .min(1, '휴대폰 번호를 입력해 주세요.')
    .regex(
      /^01([0|1|6|7|8|9])-?([0-9]{3,4})-?([0-9]{4})$/,
      '올바른 휴대폰 번호 형식을 입력해 주세요.'
    ),
  password: z
    .string()
    .min(1, '비밀번호를 입력해 주세요.')
    .min(8, '비밀번호는 8자 이상 입력해 주세요.')
    .regex(
      /^(?=.*[a-zA-Z])(?=.*[0-9])(?=.*[!@#$%^&*])/,
      '영문, 숫자, 특수문자를 포함해 주세요.'
    ),
  confirmPassword: z
    .string()
    .min(1, '비밀번호 확인을 입력해 주세요.'),
  termsOfService: z
    .boolean()
    .refine((val) => val === true, {
      message: '이용약관에 동의해 주세요.',
    }),
  privacyPolicy: z
    .boolean()
    .refine((val) => val === true, {
      message: '개인정보 수집 및 이용에 동의해 주세요.',
    }),
  marketing: z.boolean(),
})
  .refine((data) => data.password === data.confirmPassword, {
    message: '비밀번호가 일치하지 않습니다.',
    path: ['confirmPassword'],
  })

type SignupFormData = z.infer<typeof signupSchema>

interface SignupModalProps {
  isOpen: boolean
  onClose: () => void
  onSwitchToLogin: () => void
  onSuccess?: () => void
}

export default function SignupModal({ isOpen, onClose, onSwitchToLogin, onSuccess }: SignupModalProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    watch,
    setValue,
    getValues,
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    mode: 'onChange',
    defaultValues: {
      company: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      termsOfService: false,
      privacyPolicy: false,
      marketing: false,
    },
  })

  const password = watch('password')
  const confirmPassword = watch('confirmPassword')
  const termsOfService = watch('termsOfService')
  const privacyPolicy = watch('privacyPolicy')
  const marketing = watch('marketing')

  // 전체 동의 체크박스 상태
  const allAgreed = termsOfService && privacyPolicy && marketing

  // 전체 동의 체크박스 핸들러
  const handleAllAgree = (checked: boolean) => {
    setValue('termsOfService', checked)
    setValue('privacyPolicy', checked)
    setValue('marketing', checked)
  }

  const onSubmit = async (data: SignupFormData) => {
    setIsSubmitting(true)
    setServerError(null)

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          company: data.company,
          email: data.email,
          phone: data.phone,
          password: data.password,
          marketing: data.marketing,
        }),
      })

      const responseData = await response.json()

      if (response.ok) {
        // 회원가입 성공
        console.log('회원가입 성공:', responseData)

        // localStorage에 인증 정보 저장
        localStorage.setItem('isAuthenticated', 'true')
        localStorage.setItem('userName', data.company)

        // onSuccess 콜백 호출 (있는 경우)
        if (onSuccess) {
          onSuccess()
        } else {
          onClose()
          onSwitchToLogin()
        }
      } else {
        // 회원가입 실패
        setServerError(responseData.error || '회원가입에 실패했습니다.')
      }
    } catch (error) {
      console.error('회원가입 오류:', error)
      setServerError('회원가입 처리 중 오류가 발생했습니다.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] p-0 gap-0 rounded-[40px] border-0 max-h-[90vh] overflow-y-auto">
        <div className="relative bg-white rounded-[40px] p-6">
          <DialogTitle className="text-2xl font-semibold text-center text-neutral-800 mt-0 mb-10">
            옥외광고
          </DialogTitle>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="company" className="text-base font-semibold text-neutral-800">
                  회사명
                </Label>
                <Input
                  id="company"
                  type="text"
                  placeholder="회사명 입력"
                  {...register('company')}
                  className={`h-14 px-4 text-base placeholder:text-neutral-400 ${
                    errors.company
                      ? 'border-error focus:border-error focus:ring-[#dc0000]'
                      : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                  }`}
                />
                {errors.company && (
                  <p className="mt-2 px-1 text-[13px] text-error">
                    {errors.company.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-base font-semibold text-neutral-800">
                  아이디(이메일)
                </Label>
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

              <div className="space-y-2">
                <Label htmlFor="phone" className="text-base font-semibold text-neutral-800">
                  휴대폰 번호
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="휴대폰 번호 입력 (예: 010-0000-0000)"
                  {...register('phone')}
                  className={`h-14 px-4 text-base placeholder:text-neutral-400 ${
                    errors.phone
                      ? 'border-error focus:border-error focus:ring-[#dc0000]'
                      : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                  }`}
                />
                {errors.phone && (
                  <p className="mt-2 px-1 text-[13px] text-error">
                    {errors.phone.message}
                  </p>
                )}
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
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  )}
                </div>
                {errors.password ? (
                  <p className="mt-2 px-1 text-[13px] text-error">
                    {errors.password.message}
                  </p>
                ) : (
                  <p className="text-xs text-neutral-400 mt-1">
                    영문, 숫자, 특수문자 포함 8자 이상
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-base font-semibold text-neutral-800">
                  비밀번호 확인
                </Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="비밀번호 확인"
                    {...register('confirmPassword')}
                    className={`h-14 px-4 pr-12 text-base placeholder:text-neutral-400 ${
                      errors.confirmPassword
                        ? 'border-error focus:border-error focus:ring-[#dc0000]'
                        : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                    }`}
                  />
                  {confirmPassword && confirmPassword.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  )}
                </div>
                {errors.confirmPassword && (
                  <p className="mt-2 px-1 text-[13px] text-error">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <div className="space-y-3 pt-2">
                {/* 전체 동의 */}
                <div className="pb-2 border-b border-neutral-200">
                  <div className="flex items-start space-x-2">
                    <Checkbox
                      id="allAgree"
                      checked={allAgreed}
                      onCheckedChange={handleAllAgree}
                      className="h-5 w-5 mt-0.5 rounded border-neutral-200 data-[state=checked]:bg-neutral-800 data-[state=checked]:border-neutral-800"
                    />
                    <label htmlFor="allAgree" className="text-sm font-semibold text-neutral-800 cursor-pointer">
                      약관 전체 동의
                    </label>
                  </div>
                </div>

                {/* 개별 동의 항목들 */}
                <div className="flex items-start space-x-2">
                  <Checkbox
                    id="termsOfService"
                    checked={termsOfService}
                    onCheckedChange={(checked) => setValue('termsOfService', checked as boolean)}
                    className="h-5 w-5 mt-0.5 rounded border-neutral-200 data-[state=checked]:bg-neutral-800 data-[state=checked]:border-neutral-800"
                  />
                  <label htmlFor="termsOfService" className="text-sm text-neutral-600 cursor-pointer">
                    <span className="text-success">[필수]</span> 이용약관 동의
                  </label>
                </div>

                <div className="flex items-start space-x-2">
                  <Checkbox
                    id="privacyPolicy"
                    checked={privacyPolicy}
                    onCheckedChange={(checked) => setValue('privacyPolicy', checked as boolean)}
                    className="h-5 w-5 mt-0.5 rounded border-neutral-200 data-[state=checked]:bg-neutral-800 data-[state=checked]:border-neutral-800"
                  />
                  <label htmlFor="privacyPolicy" className="text-sm text-neutral-600 cursor-pointer">
                    <span className="text-success">[필수]</span> 개인정보 수집 및 이용동의
                  </label>
                </div>

                <div className="flex items-start space-x-2">
                  <Checkbox
                    id="marketing"
                    checked={marketing}
                    onCheckedChange={(checked) => setValue('marketing', checked as boolean)}
                    className="h-5 w-5 mt-0.5 rounded border-neutral-200 data-[state=checked]:bg-neutral-800 data-[state=checked]:border-neutral-800"
                  />
                  <label htmlFor="marketing" className="text-sm text-neutral-600 cursor-pointer">
                    <span className="text-neutral-400">[선택]</span> 홍보 및 마케팅 정보 수신 동의
                  </label>
                </div>
              </div>
              {(errors.termsOfService || errors.privacyPolicy) && (
                <p className="px-1 text-[13px] text-error">
                  {errors.termsOfService?.message || errors.privacyPolicy?.message}
                </p>
              )}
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
                {isSubmitting ? '회원가입 중...' : '회원가입'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onSwitchToLogin}
                className="w-full h-12 text-sm font-semibold border-neutral-800 text-neutral-800 hover:bg-gray-50"
              >
                로그인
              </Button>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-neutral-100" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-2.5 text-[13px] text-neutral-400">간편 회원가입</span>
              </div>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}