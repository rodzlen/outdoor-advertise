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
import { useV1CampaignsAiCreateCreateMutation } from '@/generated/swagger/CampaignsAi/CampaignsAi.query'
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
    budget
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

    // RequestRequestType 형식으로 데이터 구성
    const locationSelection = currentCampaign.locationSelection
    
    // 간편 선택을 위한 지역명 → 법정동 코드 매핑
    const REGION_TO_LEGAL_CODE = {
      '대한민국 전 지역': '0000000000',
      '서울특별시': '1100000000', 
      '부산광역시': '2600000000'
    } as const
    
    const location_code = (() => {
      // 먼저 locationDetails에서 legalCode 확인 (검색 선택의 경우)
      if (locationSelection?.locationDetails?.[0]?.legalCode) {
        return locationSelection.locationDetails[0].legalCode
      }
      
      // selectedAreas에서 지역명 확인 후 법정동 코드로 변환 (간편 선택의 경우)
      const selectedArea = locationSelection?.selectedAreas?.[0]
      if (selectedArea && selectedArea in REGION_TO_LEGAL_CODE) {
        return REGION_TO_LEGAL_CODE[selectedArea as keyof typeof REGION_TO_LEGAL_CODE]
      }
      
      return ''
    })()
    
    const requestData = {
      location_code,
      month: currentCampaign.duration?.months || 1,
      budget: budget || 1000000,
      purpose: watchedAiPrompt,
      advertiser_type: 'company' as const // Enterprise이므로 'company'
    }

    console.log('API 요청 데이터:', requestData)

    // AI 캠페인 생성 API 호출
    createCampaignMutation.mutate({ data: requestData })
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
      <WizardNavigation 
        onSubmit={handleSubmit} 
        isSubmitting={createCampaignMutation.isPending}
      />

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

      {/* AI 캠페인 생성 로딩 오버레이 */}
      {createCampaignMutation.isPending && (
        <LoadingOverlay message="AI 분석 중입니다..." />
      )}
    </div>
  )
}