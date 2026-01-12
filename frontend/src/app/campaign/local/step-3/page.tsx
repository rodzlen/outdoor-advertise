'use client'

import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useLocalCampaignStore } from '@/stores/local-campaign-store'
import { WizardHeader } from '@/app/campaign/local/_source/components/WizardHeader'
import { WizardNavigation } from '@/app/campaign/local/_source/components/WizardNavigation'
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
    .refine((val) => val.trim().length >= 10, {
      message: '최소 10자 이상 입력해주세요',
    })
    .refine((val) => val.length <= 500, {
      message: '최대 500자까지 입력 가능합니다',
    }),
})

type FormData = z.infer<typeof aiPromptSchema>

export default function LocalCampaignStep3Page() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()
  const { step1, step2, step3, updateStep3, setCurrentStep, setStepCompleted } =
    useLocalCampaignStore()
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

  // AI 캠페인 생성 뮤테이션
  const createCampaignMutation = useV1CampaignsAiCreateCreateMutation({
    options: {
      onSuccess: (data) => {
        console.log('로컬 캠페인 생성 성공:', data)
        // 캠페인 상세 페이지로 이동
        router.push(`/campaigns/${data.campaign_id}`)
      },
      onError: (error: any) => {
        console.error('로컬 캠페인 생성 실패 전체:', error)
        console.error('error.status:', error?.status)
        console.error('error.data:', error?.data)
        console.error('error.response:', error?.response)
        console.error('error.response.data:', error?.response?.data)

        // 400 에러의 경우 백엔드에서 온 에러 메시지 사용
        const errorMessage =
          error?.data?.detail ||
          error?.response?.data?.detail ||
          error?.detail ||
          '캠페인 생성 중 오류가 발생했습니다. 다시 시도해주세요.'

        if (error?.status === 400 || error?.response?.status === 400) {
          addNotification({
            type: 'error',
            title: '캠페인 생성 실패',
            message: errorMessage,
          })
        } else {
          // 기타 에러의 경우 일반적인 에러 메시지
          addNotification({
            type: 'error',
            title: '캠페인 생성 실패',
            message: '캠페인 생성 중 오류가 발생했습니다. 다시 시도해주세요.',
          })
        }
      },
    },
  })

  const {
    control,
    setValue,
    watch,
    formState: { errors, isValid },
  } = useForm<FormData>({
    resolver: zodResolver(aiPromptSchema),
    defaultValues: {
      aiPrompt: step3.aiPrompt || '',
    },
    mode: 'onChange',
  })

  const watchedAiPrompt = watch('aiPrompt')

  useEffect(() => {
    setCurrentStep(3)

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
      updateStep3({ aiPrompt: watchedAiPrompt })
    }
  }, [watchedAiPrompt, updateStep3])

  // 초기값 설정 - 컴포넌트 마운트 시 한 번만
  useEffect(() => {
    if (step3.aiPrompt) {
      setValue('aiPrompt', step3.aiPrompt)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // AI 프롬프트 유효성에 따라 step 완료 상태 설정
  useEffect(() => {
    setStepCompleted(3, isValid)
  }, [isValid, setStepCompleted])

  // 실제 API 호출 로직 (인증 체크 없음)
  const submitCampaign = async () => {
    // addresses에서 법정동코드 수집 (로컬은 1개)
    const location_codes = step1.addresses?.length > 0 ? [step1.addresses[0].legalCode] : []

    // 하위 호환성: addresses가 없으면 기존 방식 사용
    if (location_codes.length === 0) {
      // locationDetails에서 모든 legalCode 수집
      if (step1.locationDetails) {
        step1.locationDetails.forEach((detail) => {
          if (detail.legalCode) {
            location_codes.push(detail.legalCode)
          }
        })
      }

      // 기존 단일 locationDetail도 확인
      if (location_codes.length === 0 && step1.locationDetail?.legalCode) {
        location_codes.push(step1.locationDetail.legalCode)
      }
    }

    // RequestRequestType 형식으로 데이터 구성 (로컬 캠페인)
    const requestData = {
      location_codes: location_codes,
      month: 1, // 로컬은 일반적으로 1개월
      budget: step2.monthlyBudget || 1000000,
      purpose: watchedAiPrompt,
      advertiser_type: 'local' as const, // Local이므로 'local'
    }

    console.log('로컬 캠페인 API 요청 데이터:', requestData)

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
          {/* 타이틀 */}
          <h1 className="mb-2 text-center text-2xl leading-tight font-semibold tracking-tight text-neutral-800 sm:mb-3 sm:text-3xl sm:leading-snug sm:tracking-[-0.5px] md:text-4xl lg:text-[40px] lg:leading-[1.3] lg:tracking-[-1px]">
            광고 목적에 대해 알려주세요
          </h1>
          <p className="mb-6 text-center text-base tracking-normal text-neutral-600 sm:mb-8 sm:text-lg sm:tracking-[-0.25px] md:mb-10 md:text-xl lg:mb-12 lg:text-[20px] lg:tracking-[-0.5px]">
            AI가 캠페인 플래닝을 도와드립니다
          </p>

          {/* AI 프롬프트 입력 영역 */}
          <div className="flex justify-center">
            <div className="relative w-full max-w-[618px]">
              <Controller
                name="aiPrompt"
                control={control}
                render={({ field: { value, onChange } }) => (
                  <>
                    <textarea
                      value={value}
                      onChange={(e) => {
                        const newValue = e.target.value
                        if (newValue.length <= 500) {
                          onChange(newValue)
                        }
                      }}
                      placeholder={`e.g.)\n신제품 런칭을 위한 브랜드 인지도 향상이 목적입니다. 30대 직장인을 타겟으로 하며, 지하철역이나 버스정류장 등 대중교통 이용객이 많은 곳에 광고를 집행하고 싶습니다.`}
                      className={`h-[200px] w-full resize-none rounded-xl border bg-white px-3 py-3 text-sm leading-relaxed tracking-[-0.2px] text-neutral-800 placeholder-[#999999] transition-colors sm:h-[250px] sm:rounded-2xl sm:px-4 sm:py-4 sm:text-base sm:tracking-[-0.3px] md:h-[280px] lg:h-[300px] lg:rounded-[20px] lg:tracking-[-0.4px] ${
                        errors.aiPrompt
                          ? 'border-red-500'
                          : value
                            ? 'border-neutral-200'
                            : 'border-neutral-200 hover:bg-neutral-50 focus:border-neutral-800 focus:hover:bg-white'
                      }`}
                      style={{ outline: 'none' }}
                    />
                    {/* 글자 수 카운터 및 에러 메시지 */}
                    <div className="absolute right-2 bottom-2 text-xs text-neutral-400 sm:right-3 sm:bottom-3 sm:text-sm lg:right-4 lg:bottom-4">
                      {value.length}/500
                    </div>
                    {errors.aiPrompt && (
                      <div className="absolute -bottom-5 left-0 px-2 text-xs text-red-500 sm:-bottom-6 sm:text-sm">
                        {errors.aiPrompt.message}
                      </div>
                    )}
                  </>
                )}
              />
            </div>
          </div>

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
      {createCampaignMutation.isPending && <LoadingOverlay message="AI 분석 중입니다..." />}
    </div>
  )
}
