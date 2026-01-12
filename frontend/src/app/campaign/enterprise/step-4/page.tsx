'use client'

import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { WizardHeader } from '@/app/campaign/enterprise/_source/components/WizardHeader'
import { WizardNavigation } from '@/app/campaign/enterprise/_source/components/WizardNavigation'
import { AiPromptInput } from '@/app/campaign/enterprise/_source/components/steps/AiPromptInput'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { LoginModal } from '@/components/ui/modal-v2/variants/auth/login-modal'
import { SignupModal } from '@/components/ui/modal-v2/variants/auth/signup-modal'
import { PasswordResetModal } from '@/components/ui/modal-v2/variants/auth/password-reset-modal'
import {
  useV1CampaignsAiCreateCreateMutation,
  useV1CampaignsAiUsageRetrieveQuery,
} from '@/generated/swagger/CampaignsAi/CampaignsAi.query'
import { LoadingOverlay } from '@/app/(admin)/admin/_components/loading'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { useNotification } from '@/app/(admin)/admin/_components/notification'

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
  const router = useRouter()
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()
  const {
    aiPrompt,
    setAiPrompt,
    setStepCompleted,
    setCurrentStep,
    currentCampaign,
    budget,
    addresses
  } = useEnterpriseCampaignWizardStore()

  // AI 캠페인 생성 뮤테이션
  const createCampaignMutation = useV1CampaignsAiCreateCreateMutation({
    options: {
      onSuccess: (data) => {
        console.log('캠페인 생성 성공:', data)
        // 캠페인 상세 페이지로 이동
        router.push(`/campaigns/${data.campaign_id}`)
      },
      onError: (error: any) => {
        console.error('캠페인 생성 실패 전체:', error)
        console.error('error.status:', error?.status)
        console.error('error.data:', error?.data)
        console.error('error.response:', error?.response)
        console.error('error.response.data:', error?.response?.data)
        
        // 400 에러의 경우 백엔드에서 온 에러 메시지 사용
        const errorMessage = error?.data?.detail || 
                           error?.response?.data?.detail || 
                           error?.detail ||
                           "캠페인 생성 중 오류가 발생했습니다. 다시 시도해주세요."
        
        if (error?.status === 400 || error?.response?.status === 400) {
          addNotification({
            type: "error",
            title: "캠페인 생성 실패",
            message: errorMessage
          })
        } else {
          // 기타 에러의 경우 일반적인 에러 메시지
          addNotification({
            type: "error",
            title: "캠페인 생성 실패",
            message: "캠페인 생성 중 오류가 발생했습니다. 다시 시도해주세요."
          })
        }
      }
    }
  })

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
  const [isPasswordResetModalOpen, setIsPasswordResetModalOpen] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // AI 사용량 조회 (로그인 상태에서만 호출)
  const { data: usageData } = useV1CampaignsAiUsageRetrieveQuery({
    options: {
      enabled: isAuthenticated,
    },
  })
  const isUsageLimitReached = usageData?.remaining === 0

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

  // 실제 API 호출 로직 (인증 체크 없음)
  const submitCampaign = async () => {
    // RequestRequestType 형식으로 데이터 구성 - 기업 광고는 location_addresses 사용
    const requestData = {
      location_codes: [], // 기업 광고는 빈 배열
      location_addresses: addresses.map(addr => ({
        address: addr.address
      })),
      month: currentCampaign.duration?.months || 3,
      budget: budget || 10000000,
      purpose: watchedAiPrompt,
      advertiser_type: 'company' as const // Enterprise이므로 'company'
    }

    console.log('기업 광고 API 요청 데이터:', requestData)

    // AI 캠페인 생성 API 호출
    createCampaignMutation.mutate({ data: requestData })
  }

  const handleSubmit = async () => {
    // 로그인 상태 체크
    if (!isAuthenticated) {
      // 로그인 모달 표시
      setIsLoginModalOpen(true)
      return
    }

    // 로그인된 경우 바로 캠페인 제출
    await submitCampaign()
  }

  // 로그인 성공 시 호출되는 함수
  const handleLoginSuccess = () => {
    setIsAuthenticated(true)
    setIsLoginModalOpen(false)
    
    // 로그인 성공 후 바로 캠페인 제출 (인증 체크 건너뛰기)
    setTimeout(() => {
      submitCampaign()
    }, 100) // 상태 업데이트를 위한 짧은 지연
  }

  // 회원가입 성공 시 호출되는 함수
  const handleSignupSuccess = () => {
    // 회원가입만 완료된 상태이므로 isAuthenticated를 true로 설정하지 않음
    // (토큰이 없으므로 ai-usage API 호출 시 401 에러 발생)
    setIsSignupModalOpen(false)
    // 회원가입 성공 후에는 다시 로그인 모달로 이동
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

  // 로그인 모달에서 비밀번호 찾기로 전환
  const handleSwitchToPasswordReset = () => {
    setIsLoginModalOpen(false)
    setIsPasswordResetModalOpen(true)
  }

  // 비밀번호 찾기에서 로그인으로 전환
  const handleBackToLogin = () => {
    setIsPasswordResetModalOpen(false)
    setIsLoginModalOpen(true)
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex min-h-[calc(100vh-80px-120px)] flex-col items-center justify-center py-8 sm:py-12 md:py-16">
        <div className="w-full max-w-[950px] px-2 sm:px-4 lg:px-8">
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

          {/* AI 사용량 정보 */}
          {usageData && (
            <p className="mt-4 text-center text-sm text-neutral-500">
              오늘 남은 AI 캠페인 생성: {usageData.remaining}/{usageData.max_usage}회
            </p>
          )}
          {isUsageLimitReached && (
            <p className="mt-2 text-center text-sm text-red-500">
              오늘 사용량을 모두 소진했습니다. 매일 자정에 초기화됩니다.
            </p>
          )}
        </div>
      </main>
      <WizardNavigation
        onSubmit={handleSubmit}
        isSubmitting={createCampaignMutation.isPending}
        disabled={isUsageLimitReached}
      />

      {/* Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onSuccess={handleLoginSuccess}
        onSwitchToSignup={handleSwitchToSignup}
        onSwitchToPasswordReset={handleSwitchToPasswordReset}
      />

      {/* Signup Modal */}
      <SignupModal
        isOpen={isSignupModalOpen}
        onClose={() => setIsSignupModalOpen(false)}
        onSwitchToLogin={handleSwitchToLogin}
        onSuccess={handleSignupSuccess}
      />

      {/* Password Reset Modal */}
      <PasswordResetModal
        isOpen={isPasswordResetModalOpen}
        onClose={() => setIsPasswordResetModalOpen(false)}
        onSwitchToLogin={handleBackToLogin}
      />

      {/* AI 캠페인 생성 로딩 오버레이 */}
      {createCampaignMutation.isPending && (
        <LoadingOverlay message="AI 분석 중입니다..." />
      )}
    </div>
  )
}