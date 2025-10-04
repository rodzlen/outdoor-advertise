'use client'
import { useEffect, useRef } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { WizardHeader } from '@/app/(user)/campaign/enterprise/_source/components/wizard-header'
import { WizardNavigation } from '@/app/(user)/campaign/enterprise/_source/components/wizard-navigation'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { Minus, Plus } from 'lucide-react'

type FormData = {
  duration: number
}

export default function Step2Page() {
  const {
    currentCampaign,
    updateDuration,
    setStepCompleted,
    setCurrentStep,
  } = useEnterpriseCampaignWizardStore()

  const inputRef = useRef<HTMLInputElement>(null)
  const duration = currentCampaign.duration?.months || 3

  const { control, setValue, watch } = useForm<FormData>({
    defaultValues: {
      duration: duration
    }
  })

  const watchedDuration = watch('duration')

  // 페이지 마운트 시 currentStep을 2로 설정
  useEffect(() => {
    setCurrentStep(2)
  }, [setCurrentStep])

  // 초기 렌더링 시 유효한 duration이 있으면 step 2를 완료 상태로 설정
  useEffect(() => {
    if (duration >= 1 && duration <= 12) {
      setStepCompleted(2, true)
    }
  }, [duration, setStepCompleted])

  // Store와 form 동기화 - watchedDuration이 변경될 때만
  useEffect(() => {
    if (watchedDuration !== undefined) {
      updateDuration({ months: watchedDuration })
    }
  }, [watchedDuration, updateDuration])

  // 초기값 설정 - 컴포넌트 마운트 시 한 번만
  useEffect(() => {
    if (duration) {
      setValue('duration', duration)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleDecrease = () => {
    const currentValue = watchedDuration
    if (currentValue > 1) {
      setValue('duration', currentValue - 1)
    }
  }

  const handleIncrease = () => {
    const currentValue = watchedDuration
    if (currentValue < 12) {
      setValue('duration', currentValue + 1)
    }
  }

  const handleDurationClick = () => {
    setTimeout(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    }, 0)
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px-120px)] px-4 py-8 sm:py-12 md:py-16">
        {/* Title */}
        <h1 className="text-2xl sm:text-3xl md:text-[40px] font-semibold text-neutral-800 mb-12 sm:mb-16 md:mb-20 tracking-tight sm:tracking-[-0.5px] md:tracking-[-1px] text-center">
          광고 집행 기간을 알려주세요
        </h1>

        {/* Duration Selector */}
        <div className="flex items-center gap-6 sm:gap-8 md:gap-10">
          {/* Decrease Button */}
          <button
            onClick={handleDecrease}
            disabled={duration <= 1}
            className={`w-12 h-12 sm:w-14 sm:h-14 md:w-[60px] md:h-[60px] rounded-full border flex items-center justify-center transition-all ${
              duration > 1
                ? 'bg-white border-neutral-200 hover:bg-gray-50'
                : 'bg-gray-50 border-gray-200 cursor-not-allowed opacity-50'
            }`}
          >
            <Minus className="w-5 h-5 sm:w-6 sm:h-6 text-neutral-800" />
          </button>

          {/* Duration Display */}
          <div
            className="bg-white border-2 border-neutral-800 rounded-xl px-6 sm:px-8 md:px-10 py-4 sm:py-5 min-w-[150px] sm:min-w-[180px] md:min-w-[200px] cursor-text"
            onClick={handleDurationClick}
          >
            <div className="flex items-end justify-center gap-1.5">
              <Controller
                name="duration"
                control={control}
                rules={{
                  min: 1,
                  max: 12,
                  validate: (value) => {
                    const num = Number(value)
                    return (num >= 1 && num <= 12) || '1~12 사이의 숫자를 입력하세요'
                  }
                }}
                render={({ field }) => (
                  <>
                    <input
                      {...field}
                      ref={inputRef}
                      type="number"
                      min="1"
                      max="12"
                      className="w-12 sm:w-14 md:w-[60px] text-2xl sm:text-3xl md:text-[32px] font-semibold text-neutral-800 tracking-tight sm:tracking-[-0.5px] md:tracking-[-0.8px] leading-none bg-transparent outline-none text-center appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      onChange={(e) => {
                        const value = parseInt(e.target.value, 10)
                        if (!isNaN(value) && value >= 1 && value <= 12) {
                          field.onChange(value)
                        } else if (e.target.value === '') {
                          field.onChange(1)
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur()
                        }
                      }}
                    />
                    <span className="text-xl sm:text-2xl md:text-[28px] font-light text-neutral-800 tracking-tight sm:tracking-[-0.5px] md:tracking-[-0.7px] leading-none pb-[2px]">
                      개월
                    </span>
                  </>
                )}
              />
            </div>
          </div>

          {/* Increase Button */}
          <button
            onClick={handleIncrease}
            disabled={duration >= 12}
            className={`w-12 h-12 sm:w-14 sm:h-14 md:w-[60px] md:h-[60px] rounded-full border flex items-center justify-center transition-all ${
              duration < 12
                ? 'bg-white border-neutral-200 hover:bg-gray-50'
                : 'bg-gray-50 border-gray-200 cursor-not-allowed opacity-50'
            }`}
          >
            <Plus className="w-5 h-5 sm:w-6 sm:h-6 text-neutral-800" />
          </button>
        </div>
      </main>

      {/* Navigation */}
      <WizardNavigation />
    </div>
  )
}