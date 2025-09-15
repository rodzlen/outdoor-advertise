'use client'

import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { WizardHeader } from '@/components/campaign/enterprise/wizard-header'
import { WizardNavigation } from '@/components/campaign/enterprise/wizard-navigation'
import { AiPromptInput } from '@/components/campaign/enterprise/steps/ai-prompt-input'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'

type FormData = {
  aiPrompt: string
}

export default function Step4Page() {
  const {
    aiPrompt,
    setAiPrompt,
    setStepCompleted,
    setCurrentStep,
    currentCampaign
  } = useEnterpriseCampaignWizardStore()

  const { control, setValue, watch } = useForm<FormData>({
    defaultValues: {
      aiPrompt: aiPrompt || ''
    },
    mode: 'onChange'
  })

  const watchedAiPrompt = watch('aiPrompt')

  // 페이지 마운트 시 currentStep을 4로 설정
  useEffect(() => {
    setCurrentStep(4)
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
    if (watchedAiPrompt && watchedAiPrompt.trim().length >= 10) {
      setStepCompleted(4, true)
    } else {
      setStepCompleted(4, false)
    }
  }, [watchedAiPrompt, setStepCompleted])

  const handleSubmit = async () => {
    // 모든 위자드 데이터를 수집하여 AI 리포트 페이지로 전달
    // TODO: 실제 구현 시 로그인 체크 추가
    console.log('Enterprise Campaign Data:', {
      ...currentCampaign,
      aiPrompt: watchedAiPrompt
    })

    // AI 리포트 페이지로 이동
    window.location.href = '/campaign/ai-report'
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px-120px)]">
        <div className="w-full max-w-[950px] px-4">
          {/* Step Title */}
          <div className="mb-8 text-center">
            <h1 className="text-[40px] font-semibold text-[#111111] leading-[1.3] tracking-[-1px]">
              광고 목적에 대해 알려주세요
            </h1>
            <p className="text-[20px] text-[#555555] mt-4 tracking-[-0.5px]">
              AI가 캠페인 플래닝을 도와드립니다
            </p>
          </div>

          {/* AI Prompt Input Component with Controller */}
          <Controller
            name="aiPrompt"
            control={control}
            rules={{
              required: '광고 목적을 입력해주세요',
              minLength: {
                value: 10,
                message: '최소 10자 이상 입력해주세요'
              },
              maxLength: {
                value: 500,
                message: '최대 500자까지 입력 가능합니다'
              }
            }}
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <AiPromptInput
                value={value}
                onChange={(newValue) => onChange(newValue)}
                error={error?.message}
              />
            )}
          />
        </div>
      </main>

      {/* Navigation */}
      <WizardNavigation onSubmit={handleSubmit} />
    </div>
  )
}