'use client'

import { useEffect, useRef } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { Minus, Plus } from 'lucide-react'

type FormData = {
  duration: number
}

export function DurationSelector() {
  const { currentCampaign, updateDuration, setStepCompleted } = useEnterpriseCampaignWizardStore()

  const inputRef = useRef<HTMLInputElement>(null)
  const duration = currentCampaign.duration?.months || 3

  const { control, setValue, watch } = useForm<FormData>({
    defaultValues: {
      duration: duration,
    },
  })

  const watchedDuration = watch('duration')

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
    <div className="flex items-center gap-6 sm:gap-8 md:gap-10">
      {/* Decrease Button */}
      <button
        onClick={handleDecrease}
        disabled={duration <= 1}
        className={`duration-fast flex h-12 w-12 items-center justify-center rounded-full border transition-all sm:h-14 sm:w-14 md:h-[60px] md:w-[60px] ${
          duration > 1
            ? 'border-neutral-200 bg-white hover:bg-neutral-50'
            : 'cursor-not-allowed border-neutral-200 bg-neutral-50 opacity-50'
        }`}
      >
        <Minus className="h-5 w-5 text-neutral-800 sm:h-6 sm:w-6" />
      </button>

      {/* Duration Display */}
      <div
        className="min-w-[150px] cursor-text rounded-xl border-2 border-neutral-800 bg-white px-6 py-4 sm:min-w-[180px] sm:px-8 sm:py-5 md:min-w-[200px] md:px-10"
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
              },
            }}
            render={({ field }) => (
              <div className="text-center">
                <input
                  {...field}
                  ref={inputRef}
                  type="number"
                  min="1"
                  max="12"
                  className="w-16 appearance-none bg-transparent text-center text-2xl leading-none font-semibold text-neutral-800 outline-none sm:w-20 sm:text-3xl md:w-24 md:text-[32px] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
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
                <span className="pb-[2px] text-center text-xl leading-none font-light text-neutral-800 sm:text-2xl md:text-[28px]">
                  개월
                </span>
              </div>
            )}
          />
        </div>
      </div>

      {/* Increase Button */}
      <button
        onClick={handleIncrease}
        disabled={duration >= 12}
        className={`duration-fast flex h-12 w-12 items-center justify-center rounded-full border transition-all sm:h-14 sm:w-14 md:h-[60px] md:w-[60px] ${
          duration < 12
            ? 'border-neutral-200 bg-white hover:bg-neutral-50'
            : 'cursor-not-allowed border-neutral-200 bg-neutral-50 opacity-50'
        }`}
      >
        <Plus className="h-5 w-5 text-neutral-800 sm:h-6 sm:w-6" />
      </button>
    </div>
  )
}
