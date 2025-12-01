'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '../../core/modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Eye, EyeOff, ChevronRight } from 'lucide-react'
import { useV1UsersAuthSignupCreateMutation } from '@/generated/swagger/UserUser/UserUser.query'
import { formatPhoneNumber, extractPhoneNumbers } from '@/utils/phone-format'

// Zod 스키마 정의
const signupSchema = z
  .object({
    company: z
      .string()
      .min(1, '회사명을 입력해 주세요.')
      .min(2, '회사명은 2자 이상 입력해 주세요.')
      .max(50, '회사명은 50자 이하로 입력해 주세요.'),
    name: z
      .string()
      .min(1, '이름을 입력해 주세요.')
      .min(2, '이름은 2자 이상 입력해 주세요.')
      .max(50, '이름은 50자 이하로 입력해 주세요.'),
    phone: z
      .string()
      .min(1, '전화번호를 입력해 주세요.')
      .regex(
        /^01([0|1|6|7|8|9])-?([0-9]{3,4})-?([0-9]{4})$/,
        '올바른 전화번호 형식을 입력해 주세요.'
      ),
    email: z
      .string()
      .min(1, '아이디(이메일)를 입력해 주세요.')
      .email('올바른 형식의 이메일 주소를 입력해 주세요.'),
    password: z
      .string()
      .min(1, '비밀번호를 입력해 주세요.')
      .min(8, '비밀번호는 8자 이상 입력해 주세요.')
      .regex(/^(?=.*[a-zA-Z])(?=.*[0-9])(?=.*[!@#$%^&*])/, '영문, 숫자, 특수문자를 포함해 주세요.'),
    confirmPassword: z.string().min(1, '비밀번호 확인을 입력해 주세요.'),
    termsOfService: z.boolean().refine((val) => val === true, {
      message: '이용약관에 동의해 주세요.',
    }),
    privacyPolicy: z.boolean().refine((val) => val === true, {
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
  onSwitchToLogin?: () => void
  onSuccess?: () => void
}

export function SignupModal({ isOpen, onClose, onSwitchToLogin, onSuccess }: SignupModalProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)

  // 자동 생성된 회원가입 Mutation Hook
  const { mutateAsync: signup, isPending: isSubmitting } = useV1UsersAuthSignupCreateMutation({})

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
      name: '',
      phone: '',
      email: '',
      password: '',
      confirmPassword: '',
      termsOfService: false,
      privacyPolicy: false,
      marketing: false,
    },
  })

  const password = watch('password')
  const confirmPassword = watch('confirmPassword')
  const allTerms = watch(['termsOfService', 'privacyPolicy', 'marketing'])

  const handleAllTermsChange = (checked: boolean) => {
    setValue('termsOfService', checked, { shouldValidate: true })
    setValue('privacyPolicy', checked, { shouldValidate: true })
    setValue('marketing', checked, { shouldValidate: true })
  }

  const onSubmit = async (data: SignupFormData) => {
    setServerError(null)
    setPhoneError(null)
    setEmailError(null)

    try {
      await signup({
        data: {
          email: data.email,
          password: data.password,
          password_confirm: data.confirmPassword,
          company_name: data.company,
          name: data.name,
          phone: data.phone,
          terms_agreed: {
            tos: getValues('termsOfService'),
            privacy: getValues('privacyPolicy'),
            marketing: getValues('marketing'),
          },
          is_profile_completed: true,
        },
      })

      // 회원가입 성공
      console.log('회원가입 성공')

      if (onSuccess) {
        onSuccess()
      }

      // 로그인 페이지로 전환
      if (onSwitchToLogin) {
        onSwitchToLogin()
      }
    } catch (error: any) {
      // 필드별 에러 메시지 확인
      const responseData = error?.response?.data
      const emailErrorMsg = responseData?.email?.[0]
      const phoneErrorMsg = responseData?.phone?.[0]
      
      // 전화번호 에러가 있으면 별도로 설정
      if (phoneErrorMsg) {
        setPhoneError(phoneErrorMsg)
      }
      
      // 이메일 에러가 있으면 별도로 설정
      if (emailErrorMsg) {
        setEmailError(emailErrorMsg)
      }
      
      // 필드별 에러가 없는 경우에만 일반 에러 메시지 설정
      if (!emailErrorMsg && !phoneErrorMsg) {
        const errorMessage = responseData?.message 
          || error?.message 
          || '회원가입에 실패했습니다.'
        setServerError(errorMessage)
      }
      
      console.error('회원가입 실패:', error)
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
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* 회사명 */}
          <div>
            <Label
              htmlFor="company"
              className="mb-2 block text-base font-semibold text-neutral-800"
            >
              회사명
            </Label>
            <Input
              id="company"
              type="text"
              placeholder="회사명 입력"
              {...register('company')}
              className={`h-14 rounded-lg px-4 text-base placeholder:text-neutral-400 ${
                errors.company
                  ? 'border-error focus:border-error focus:ring-[#dc0000]'
                  : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
              }`}
            />
            {errors.company && (
              <p className="text-error mt-2 px-1 text-[13px]">{errors.company.message}</p>
            )}
          </div>

          {/* 이름 */}
          <div>
            <Label htmlFor="name" className="mb-2 block text-base font-semibold text-neutral-800">
              이름
            </Label>
            <Input
              id="name"
              type="text"
              placeholder="이름 입력"
              {...register('name')}
              className={`h-14 rounded-lg px-4 text-base placeholder:text-neutral-400 ${
                errors.name
                  ? 'border-error focus:border-error focus:ring-[#dc0000]'
                  : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
              }`}
            />
            {errors.name && (
              <p className="text-error mt-2 px-1 text-[13px]">{errors.name.message}</p>
            )}
          </div>

          {/* 전화번호 */}
          <div>
            <Label htmlFor="phone" className="mb-2 block text-base font-semibold text-neutral-800">
              전화번호<span className="text-error">*</span>
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder="010-0000-0000"
              {...register('phone', {
                onChange: (e) => {
                  const formatted = formatPhoneNumber(e.target.value)
                  setValue('phone', formatted, { shouldValidate: true })
                }
              })}
              className={`h-14 rounded-lg px-4 text-base placeholder:text-neutral-400 ${
                errors.phone
                  ? 'border-error focus:border-error focus:ring-[#dc0000]'
                  : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
              }`}
            />
            {errors.phone && (
              <p className="text-error mt-2 px-1 text-[13px]">{errors.phone.message}</p>
            )}
            {phoneError && (
              <p className="text-error mt-2 px-1 text-[13px]">{phoneError}</p>
            )}
          </div>

          {/* 아이디(이메일) */}
          <div>
            <Label htmlFor="email" className="mb-2 block text-base font-semibold text-neutral-800">
              아이디(이메일)<span className="text-error">*</span>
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
            {emailError && (
              <p className="text-error mt-2 px-1 text-[13px]">{emailError}</p>
            )}
          </div>

          {/* 비밀번호 */}
          <div>
            <Label
              htmlFor="password"
              className="mb-2 block text-base font-semibold text-neutral-800"
            >
              비밀번호<span className="text-error">*</span>
            </Label>
            <div className="relative space-y-2.5">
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
            <div className="relative mt-2.5">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="비밀번호 입력 확인"
                {...register('confirmPassword')}
                className={`h-14 rounded-lg px-4 pr-12 text-base placeholder:text-neutral-400 ${
                  errors.confirmPassword
                    ? 'border-error focus:border-error focus:ring-[#dc0000]'
                    : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                }`}
              />
              {confirmPassword && confirmPassword.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute top-[28px] right-4 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              )}
              {errors.confirmPassword && (
                <p className="text-error mt-2 px-1 text-[13px]">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          {/* 약관 동의 */}
          <div className="!mt-10 space-y-2">
            <div className="flex items-center space-x-2.5">
              <Checkbox
                id="all-terms"
                checked={allTerms.every(Boolean)}
                onCheckedChange={handleAllTermsChange}
                className="h-6 w-6 rounded border-neutral-200 data-[state=checked]:border-neutral-800 data-[state=checked]:bg-neutral-800"
              />
              <label
                htmlFor="all-terms"
                className="cursor-pointer text-base font-semibold text-neutral-800"
              >
                약관 전체동의
              </label>
            </div>

            <div className="flex items-center space-x-2.5">
              <Checkbox
                id="terms"
                checked={watch('termsOfService')}
                onCheckedChange={(checked) =>
                  setValue('termsOfService', checked as boolean, { shouldValidate: true })
                }
                className="h-6 w-6 rounded border-neutral-200 data-[state=checked]:border-neutral-800 data-[state=checked]:bg-neutral-800"
              />
              <div className="flex-1 flex items-center justify-between">
                <label htmlFor="terms" className="cursor-pointer text-[14px] text-neutral-800">
                  이용약관 동의 (필수)
                </label>
                <button
                  type="button"
                  onClick={() => window.open('/terms', '_blank')}
                  className="flex items-center text-neutral-400 hover:text-neutral-600 transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
            {errors.termsOfService && (
              <p className="text-error ml-8 text-[12px]">{errors.termsOfService.message}</p>
            )}

            <div className="flex items-center space-x-2.5">
              <Checkbox
                id="privacy"
                checked={watch('privacyPolicy')}
                onCheckedChange={(checked) =>
                  setValue('privacyPolicy', checked as boolean, { shouldValidate: true })
                }
                className="h-6 w-6 rounded border-neutral-200 data-[state=checked]:border-neutral-800 data-[state=checked]:bg-neutral-800"
              />
              <div className="flex-1 flex items-center justify-between">
                <label htmlFor="privacy" className="cursor-pointer text-[14px] text-neutral-800">
                  개인정보 수집 및 이용동의 (필수)
                </label>
                <button
                  type="button"
                  onClick={() => window.open('/privacy', '_blank')}
                  className="flex items-center text-neutral-400 hover:text-neutral-600 transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
            {errors.privacyPolicy && (
              <p className="text-error ml-8 text-[12px]">{errors.privacyPolicy.message}</p>
            )}

            <div className="flex items-center space-x-2.5">
              <Checkbox
                id="marketing"
                checked={watch('marketing')}
                onCheckedChange={(checked) =>
                  setValue('marketing', checked as boolean, { shouldValidate: true })
                }
                className="h-6 w-6 rounded border-neutral-200 data-[state=checked]:border-neutral-800 data-[state=checked]:bg-neutral-800"
              />
              <label htmlFor="marketing" className="cursor-pointer text-[14px] text-neutral-800">
                홍보 및 마케팅 정보 수신 동의 (선택)
              </label>
            </div>
          </div>

          {serverError && (
            <div className="border-error text-error rounded border bg-red-50 px-4 py-3 text-sm">
              {serverError}
            </div>
          )}

          <div className="!mt-10 space-y-3">
            <Button
              type="submit"
              disabled={!isValid || isSubmitting}
              className={`h-12 w-full rounded-lg text-[14px] font-semibold transition-colors ${
                isValid && !isSubmitting
                  ? 'bg-brand-primary hover:bg-brand-primary-dark active:bg-brand-primary-dark text-white'
                  : 'cursor-not-allowed bg-neutral-100 text-neutral-400'
              }`}
            >
              {isSubmitting ? '가입 중...' : '가입하기'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onSwitchToLogin}
              className="h-12 w-full rounded-lg text-[16px] font-semibold text-neutral-800 transition-colors hover:bg-[#F1F1F5]"
            >
              로그인으로 돌아가기
            </Button>
          </div>
        </form>
      </Modal.Body>
    </Modal>
  )
}
