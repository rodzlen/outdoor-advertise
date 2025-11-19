'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '../../core/modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Eye, EyeOff } from 'lucide-react'
import {
  useV1UsersAuthPasswordResetCreateMutation,
  useV1UsersAuthPasswordVerifyCreateMutation,
  useV1UsersAuthPasswordConfirmCreateMutation,
} from '@/generated/swagger/UsersPasswordReset/UsersPasswordReset.query'
import { useNotification } from '@/app/(admin)/admin/_components/notification'

// Step 1: 사용자 정보 입력
const step1Schema = z.object({
  email: z
    .string()
    .min(1, '이메일을 입력해 주세요.')
    .email('올바른 형식의 이메일 주소를 입력해 주세요.'),
  name: z.string().min(1, '이름을 입력해 주세요.'),
  company_name: z.string().min(1, '회사 이름을 입력해 주세요.'),
})

// Step 2: 인증번호 입력
const step2Schema = z.object({
  code: z
    .string()
    .min(6, '인증번호 6자리를 입력해 주세요.')
    .max(6, '인증번호는 6자리입니다.')
    .regex(/^\d+$/, '숫자만 입력해 주세요.'),
})

// Step 3: 새 비밀번호 입력
const step3Schema = z
  .object({
    new_password: z.string().min(8, '비밀번호는 8자 이상이어야 합니다.'),
    confirm_password: z.string().min(8, '비밀번호는 8자 이상이어야 합니다.'),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: '비밀번호가 일치하지 않습니다.',
    path: ['confirm_password'],
  })

type Step1FormData = z.infer<typeof step1Schema>
type Step2FormData = z.infer<typeof step2Schema>
type Step3FormData = z.infer<typeof step3Schema>

interface PasswordResetModalProps {
  isOpen: boolean
  onClose: () => void
  onSwitchToLogin?: () => void
}

export function PasswordResetModal({
  isOpen,
  onClose,
  onSwitchToLogin,
}: PasswordResetModalProps) {
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [state, setState] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [timer, setTimer] = useState(0)
  const { addNotification } = useNotification()

  // API Mutations
  const resetRequestMutation = useV1UsersAuthPasswordResetCreateMutation({})
  const verifyCodeMutation = useV1UsersAuthPasswordVerifyCreateMutation({})
  const confirmResetMutation = useV1UsersAuthPasswordConfirmCreateMutation({})

  // Step 1 Form
  const form1 = useForm<Step1FormData>({
    resolver: zodResolver(step1Schema),
    mode: 'onChange',
  })

  // Step 2 Form
  const form2 = useForm<Step2FormData>({
    resolver: zodResolver(step2Schema),
    mode: 'onChange',
  })

  // Step 3 Form
  const form3 = useForm<Step3FormData>({
    resolver: zodResolver(step3Schema),
    mode: 'onChange',
  })

  // 타이머 관리
  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => {
        setTimer((prev) => prev - 1)
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [timer])

  // 모달 닫힐 때 초기화
  useEffect(() => {
    if (!isOpen) {
      setStep(1)
      setEmail('')
      setState('')
      setTimer(0)
      form1.reset()
      form2.reset()
      form3.reset()
    }
  }, [isOpen, form1, form2, form3])

  // Step 1: 인증번호 발송
  const handleStep1Submit = async (data: Step1FormData) => {
    try {
      await resetRequestMutation.mutateAsync({
        data: {
          email: data.email,
          name: data.name,
          company_name: data.company_name,
        },
      })

      setEmail(data.email)
      setStep(2)
      setTimer(180) // 3분 타이머 시작

      addNotification({
        type: 'success',
        title: '인증번호 발송',
        message: '이메일로 인증번호가 발송되었습니다.',
      })
    } catch (error: any) {
      const message =
        error?.response?.data?.message || '사용자 정보를 확인할 수 없습니다.'
      addNotification({
        type: 'error',
        title: '인증번호 발송 실패',
        message,
      })
    }
  }

  // Step 2: 인증번호 확인
  const handleStep2Submit = async (data: Step2FormData) => {
    try {
      const response = await verifyCodeMutation.mutateAsync({
        data: {
          email: email,
          code: data.code,
        },
      })

      // 응답에서 state 토큰 추출
      if (response?.state) {
        setState(response.state)
        setTimer(0) // 타이머 정지
        
        // form3 초기화
        form3.reset({
          new_password: '',
          confirm_password: ''
        })
        
        setStep(3)

        addNotification({
          type: 'success',
          title: '인증 성공',
          message: '이제 새 비밀번호를 설정해 주세요.',
        })
      } else {
        throw new Error('인증 상태를 받을 수 없습니다.')
      }
    } catch (error: any) {
      const message = error?.response?.data?.message || '잘못된 인증번호입니다.'
      addNotification({
        type: 'error',
        title: '인증 실패',
        message,
      })
    }
  }

  // Step 3: 비밀번호 재설정
  const handleStep3Submit = async (data: Step3FormData) => {
    try {
      await confirmResetMutation.mutateAsync({
        data: {
          email: email,
          state: state,
          new_password: data.new_password,
          confirm_password: data.confirm_password,
        },
      })

      addNotification({
        type: 'success',
        title: '비밀번호 재설정 완료',
        message: '새로운 비밀번호로 로그인해 주세요.',
      })

      // 로그인 모달로 전환
      if (onSwitchToLogin) {
        onClose()
        setTimeout(onSwitchToLogin, 100)
      } else {
        onClose()
      }
    } catch (error: any) {
      const message =
        error?.response?.data?.message || '비밀번호 재설정에 실패했습니다.'
      addNotification({
        type: 'error',
        title: '비밀번호 재설정 실패',
        message,
      })
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const renderStepIndicator = () => (
    <div className="mb-8 flex items-center justify-center space-x-2">
      {[1, 2, 3].map((num) => (
        <div key={num} className="flex items-center">
          <div
            className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
              step >= num
                ? 'bg-brand-primary text-white'
                : 'bg-neutral-100 text-neutral-400'
            }`}
          >
            {num}
          </div>
          {num < 3 && (
            <div
              className={`w-12 h-0.5 mx-1 transition-colors ${
                step > num ? 'bg-brand-primary' : 'bg-neutral-200'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  )

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <form onSubmit={form1.handleSubmit(handleStep1Submit)} className="space-y-6">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold text-neutral-800">본인 확인</h3>
              <p className="text-sm text-neutral-600 mt-2">
                가입 시 입력한 정보를 입력해 주세요.
              </p>
            </div>

            <div>
              <Label
                htmlFor="email"
                className="mb-2 block text-base font-semibold text-neutral-800"
              >
                이메일
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="이메일 입력"
                {...form1.register('email')}
                className={`h-14 rounded-lg px-4 text-base placeholder:text-neutral-400 ${
                  form1.formState.errors.email
                    ? 'border-error focus:border-error focus:ring-[#dc0000]'
                    : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                }`}
              />
              {form1.formState.errors.email && (
                <p className="text-error mt-2 px-1 text-[13px]">
                  {form1.formState.errors.email.message}
                </p>
              )}
            </div>

            <div>
              <Label
                htmlFor="name"
                className="mb-2 block text-base font-semibold text-neutral-800"
              >
                이름
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="이름 입력"
                {...form1.register('name')}
                className={`h-14 rounded-lg px-4 text-base placeholder:text-neutral-400 ${
                  form1.formState.errors.name
                    ? 'border-error focus:border-error focus:ring-[#dc0000]'
                    : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                }`}
              />
              {form1.formState.errors.name && (
                <p className="text-error mt-2 px-1 text-[13px]">
                  {form1.formState.errors.name.message}
                </p>
              )}
            </div>

            <div>
              <Label
                htmlFor="company_name"
                className="mb-2 block text-base font-semibold text-neutral-800"
              >
                회사 이름
              </Label>
              <Input
                id="company_name"
                type="text"
                placeholder="회사 이름 입력"
                {...form1.register('company_name')}
                className={`h-14 rounded-lg px-4 text-base placeholder:text-neutral-400 ${
                  form1.formState.errors.company_name
                    ? 'border-error focus:border-error focus:ring-[#dc0000]'
                    : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                }`}
              />
              {form1.formState.errors.company_name && (
                <p className="text-error mt-2 px-1 text-[13px]">
                  {form1.formState.errors.company_name.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={
                !form1.formState.isValid || resetRequestMutation.isPending
              }
              className={`h-12 w-full rounded-lg text-[16px] font-semibold transition-colors ${
                form1.formState.isValid && !resetRequestMutation.isPending
                  ? 'bg-brand-primary hover:bg-brand-primary-dark active:bg-brand-primary-dark text-white'
                  : 'cursor-not-allowed bg-neutral-100 text-neutral-400'
              }`}
            >
              {resetRequestMutation.isPending
                ? '인증번호 발송 중...'
                : '인증번호 발송'}
            </Button>
          </form>
        )

      case 2:
        return (
          <form onSubmit={form2.handleSubmit(handleStep2Submit)} className="space-y-6">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold text-neutral-800">이메일 인증</h3>
              <p className="text-sm text-neutral-600 mt-2">
                {email}로 발송된 인증번호를 입력해 주세요.
              </p>
              {timer > 0 && (
                <p className="text-sm text-brand-primary mt-2 font-semibold">
                  남은 시간: {formatTime(timer)}
                </p>
              )}
            </div>

            <div>
              <Label
                htmlFor="code"
                className="mb-2 block text-base font-semibold text-neutral-800"
              >
                인증번호
              </Label>
              <div className="flex gap-2">
                <Input
                  id="code"
                  type="text"
                  placeholder="6자리 인증번호"
                  maxLength={6}
                  autoComplete="one-time-code"
                  {...form2.register('code')}
                  className={`h-14 flex-1 rounded-lg px-4 text-base placeholder:text-neutral-400 ${
                    form2.formState.errors.code
                      ? 'border-error focus:border-error focus:ring-[#dc0000]'
                      : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                  }`}
                />
                <Button
                  type="button"
                  onClick={() => {
                    setTimer(180) // 타이머 초기화
                    form1.handleSubmit(handleStep1Submit)()
                  }}
                  disabled={resetRequestMutation.isPending}
                  variant="outline"
                  className="h-14 px-6 rounded-full border-2 border-brand-primary text-brand-primary font-semibold hover:bg-brand-primary hover:text-white transition-all duration-200 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resetRequestMutation.isPending ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span>발송중</span>
                    </div>
                  ) : (
                    '재발송'
                  )}
                </Button>
              </div>
              {form2.formState.errors.code && (
                <p className="text-error mt-2 px-1 text-[13px]">
                  {form2.formState.errors.code.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={
                !form2.formState.isValid ||
                verifyCodeMutation.isPending ||
                timer === 0
              }
              className={`h-12 w-full rounded-lg text-[16px] font-semibold transition-colors ${
                form2.formState.isValid &&
                !verifyCodeMutation.isPending &&
                timer > 0
                  ? 'bg-brand-primary hover:bg-brand-primary-dark active:bg-brand-primary-dark text-white'
                  : 'cursor-not-allowed bg-neutral-100 text-neutral-400'
              }`}
            >
              {verifyCodeMutation.isPending ? '인증 확인 중...' : '인증 확인'}
            </Button>
          </form>
        )

      case 3:
        return (
          <form onSubmit={form3.handleSubmit(handleStep3Submit)} className="space-y-6">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold text-neutral-800">
                새 비밀번호 설정
              </h3>
              <p className="text-sm text-neutral-600 mt-2">
                새로운 비밀번호를 입력해 주세요.
              </p>
            </div>

            <div>
              <Label
                htmlFor="new_password"
                className="mb-2 block text-base font-semibold text-neutral-800"
              >
                새 비밀번호
              </Label>
              <div className="relative">
                <Input
                  id="new_password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="비밀번호 입력 (8자 이상)"
                  autoComplete="new-password"
                  {...form3.register('new_password')}
                  className={`h-14 rounded-lg px-4 pr-12 text-base placeholder:text-neutral-400 ${
                    form3.formState.errors.new_password
                      ? 'border-error focus:border-error focus:ring-[#dc0000]'
                      : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                  }`}
                />
                {form3.watch('new_password') &&
                  form3.watch('new_password').length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute top-[28px] right-4 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  )}
                {form3.formState.errors.new_password && (
                  <p className="text-error mt-2 px-1 text-[13px]">
                    {form3.formState.errors.new_password.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <Label
                htmlFor="confirm_password"
                className="mb-2 block text-base font-semibold text-neutral-800"
              >
                비밀번호 확인
              </Label>
              <div className="relative">
                <Input
                  id="confirm_password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="비밀번호 확인"
                  autoComplete="new-password"
                  {...form3.register('confirm_password')}
                  className={`h-14 rounded-lg px-4 pr-12 text-base placeholder:text-neutral-400 ${
                    form3.formState.errors.confirm_password
                      ? 'border-error focus:border-error focus:ring-[#dc0000]'
                      : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                  }`}
                />
                {form3.watch('confirm_password') &&
                  form3.watch('confirm_password').length > 0 && (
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
                {form3.formState.errors.confirm_password && (
                  <p className="text-error mt-2 px-1 text-[13px]">
                    {form3.formState.errors.confirm_password.message}
                  </p>
                )}
              </div>
            </div>

            <Button
              type="submit"
              disabled={
                !form3.formState.isValid || confirmResetMutation.isPending
              }
              className={`h-12 w-full rounded-lg text-[16px] font-semibold transition-colors ${
                form3.formState.isValid && !confirmResetMutation.isPending
                  ? 'bg-brand-primary hover:bg-brand-primary-dark active:bg-brand-primary-dark text-white'
                  : 'cursor-not-allowed bg-neutral-100 text-neutral-400'
              }`}
            >
              {confirmResetMutation.isPending
                ? '비밀번호 재설정 중...'
                : '비밀번호 재설정'}
            </Button>
          </form>
        )
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="md"
      closeOnOverlayClick={
        !resetRequestMutation.isPending &&
        !verifyCodeMutation.isPending &&
        !confirmResetMutation.isPending
      }
      closeOnEsc={
        !resetRequestMutation.isPending &&
        !verifyCodeMutation.isPending &&
        !confirmResetMutation.isPending
      }
    >
      <Modal.Header>비밀번호 재설정</Modal.Header>

      <Modal.Body>
        <div className="py-2">
          {renderStepIndicator()}
          {renderStep()}
        </div>
      </Modal.Body>
    </Modal>
  )
}