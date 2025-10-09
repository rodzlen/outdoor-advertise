'use client'

import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { WizardHeader } from '@/app/campaign/enterprise/_source/components/wizard-header'
import { WizardNavigation } from '@/app/campaign/enterprise/_source/components/wizard-navigation'
import { AiPromptInput } from '@/app/campaign/enterprise/_source/components/steps/ai-prompt-input'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { LoginModal } from '@/components/ui/modal-v2/variants/auth/login-modal'
import { SignupModal } from '@/components/ui/modal-v2/variants/auth/signup-modal'

// Zod 스키마 정의
const aiPromptSchema = z.object({
  aiPrompt: z
    .string()
    .min(1, 'AI 프롬프트를 입력해주세요')
    .refine(val => val.trim().length >= 10, {
      message: '최소 10자 이상 입력해주세요'
    })
    .refine(val => val.length <= 500, {
      message: '최대 500자까지 입력 가능합니다'
    })
})

type FormData = z.infer<typeof aiPromptSchema>

export default function Step4Page() {
  const {
    aiPrompt,
    setAiPrompt,
    setStepCompleted,
    setCurrentStep,
    currentCampaign
  } = useEnterpriseCampaignWizardStore()

  const { control, setValue, watch, formState: { errors, isValid } } = useForm<FormData>({
    resolver: zodResolver(aiPromptSchema),
    defaultValues: {
      aiPrompt: aiPrompt || ''
    },
    mode: 'onChange'
  })

  const watchedAiPrompt = watch('aiPrompt')
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [isSignupModalOpen, setIsSignupModalOpen] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // 페이지 마운트 시 currentStep을 4로 설정 및 인증 상태 확인
  useEffect(() => {
    setCurrentStep(4)

    // localStorage에서 인증 상태 확인
    const checkAuth = () => {
      const authStatus = localStorage.getItem('isAuthenticated')
      setIsAuthenticated(authStatus === 'true')
    }
    checkAuth()
  }, [setCurrentStep])

  // Store와 form 동기화 - watchedAiPrompt가 변경될 때만
  useEffect(() => {
    if (watchedAiPrompt !== undefined) {
      setAiPrompt(watchedAiPrompt)
    }
  }, [watchedAiPrompt, setAiPrompt])

  // 초기값 설정 - 컴포넌트 마운트 시 한 번만
  useEffect(() => {
    if (aiPrompt) {
      setValue('aiPrompt', aiPrompt)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // AI 프롬프트 유효성에 따라 step 완료 상태 설정
  useEffect(() => {
    setStepCompleted(4, isValid)
  }, [isValid, setStepCompleted])

  const handleSubmit = async () => {
    // 로그인 상태 체크
    if (!isAuthenticated) {
      // 로그인 모달 표시
      setIsLoginModalOpen(true)
      return
    }

    // 모든 위자드 데이터를 수집하여 AI 리포트 페이지로 전달
    console.log('Enterprise Campaign Data:', {
      ...currentCampaign,
      aiPrompt: watchedAiPrompt
    })

    // AI 리포트 페이지로 이동
    window.location.href = '/campaign/ai-report'
  }

  // 로그인 성공 시 호출되는 함수
  const handleLoginSuccess = () => {
    setIsAuthenticated(true)
    setIsLoginModalOpen(false)

    // 상태 업데이트 후 직접 AI 리포트 페이지로 이동
    console.log('Enterprise Campaign Data:', {
      ...currentCampaign,
      aiPrompt: watchedAiPrompt
    })
    window.location.href = '/campaign/ai-report'
  }

  // 회원가입 성공 시 호출되는 함수
  const handleSignupSuccess = () => {
    setIsAuthenticated(true)
    setIsSignupModalOpen(false)

    // 상태 업데이트 후 직접 AI 리포트 페이지로 이동
    console.log('Enterprise Campaign Data:', {
      ...currentCampaign,
      aiPrompt: watchedAiPrompt
    })
    window.location.href = '/campaign/ai-report'
  }

  // 로그인 모달에서 회원가입으로 전환
  const handleSwitchToSignup = () => {
    setIsLoginModalOpen(false)
    setIsSignupModalOpen(true)
  }

  // 회원가입 모달에서 로그인으로 전환
  const handleSwitchToLogin = () => {
    setIsSignupModalOpen(false)
    setIsLoginModalOpen(true)
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px-120px)] py-8">
        <div className="w-full max-w-[950px] px-4 sm:px-6 lg:px-8">
          {/* Step Title */}
          <div className="mb-6 sm:mb-8 lg:mb-10 text-center">
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-semibold text-neutral-800 leading-tight sm:leading-snug lg:leading-[1.3] tracking-tight sm:tracking-[-0.5px] lg:tracking-[-1px]">
              광고 목적에 대해 알려주세요
            </h1>
            <p className="text-base sm:text-lg md:text-xl lg:text-[20px] text-neutral-600 mt-2 sm:mt-3 lg:mt-4 tracking-normal sm:tracking-[-0.25px] lg:tracking-[-0.5px]">
              AI가 캠페인 플래닝을 도와드립니다
            </p>
          </div>

          {/* AI Prompt Input Component with Controller */}
          <Controller
            name="aiPrompt"
            control={control}
            render={({ field: { value, onChange } }) => (
              <AiPromptInput
                value={value}
                onChange={(newValue) => onChange(newValue)}
                error={errors.aiPrompt?.message}
              />
            )}
          />
        </div>
      </main>

      {/* Navigation */}
      <WizardNavigation onSubmit={handleSubmit} />

      {/* Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onSuccess={handleLoginSuccess}
        onSwitchToSignup={handleSwitchToSignup}
      />

      {/* Signup Modal */}
      <SignupModal
        isOpen={isSignupModalOpen}
        onClose={() => setIsSignupModalOpen(false)}
        onSwitchToLogin={handleSwitchToLogin}
        onSuccess={handleSignupSuccess}
      />
    </div>
  )
}