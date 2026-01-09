'use client'

import { useEffect, useState, useRef } from 'react'
import { Minus, Plus } from 'lucide-react'
import { useLocalCampaignStore } from '@/stores/local-campaign-store'
import { WizardHeader } from '@/app/campaign/local/_source/components/WizardHeader'
import { WizardNavigation } from '@/app/campaign/local/_source/components/WizardNavigation'

export default function LocalCampaignStep2Page() {
  const { step2, updateStep2, setCurrentStep } = useLocalCampaignStore()
  const [budget, setBudget] = useState(step2.monthlyBudget)
  const [isEditing, setIsEditing] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setCurrentStep(2)
  }, [setCurrentStep])

  // 예산을 한글 단위로 표시하는 함수 - 숫자와 단위 분리
  const formatBudgetKorean = (
    value: number
  ): { parts: Array<{ type: 'number' | 'unit'; value: string }> } => {
    const parts: Array<{ type: 'number' | 'unit'; value: string }> = []

    if (value >= 100000000) {
      // 1억 이상
      const billion = Math.floor(value / 100000000)
      const remainder = value % 100000000

      parts.push({ type: 'number', value: billion.toString() })
      parts.push({ type: 'unit', value: '억' })

      if (remainder >= 10000000) {
        const tenMillion = Math.floor(remainder / 10000000)
        parts.push({ type: 'number', value: tenMillion.toString() })
        parts.push({ type: 'unit', value: '천만' })
      }

      parts.push({ type: 'unit', value: '원' })
      return { parts }
    }

    if (value >= 10000000) {
      // 천만 이상
      const tenMillion = Math.floor(value / 10000000)
      const remainder = value % 10000000

      parts.push({ type: 'number', value: tenMillion.toString() })
      parts.push({ type: 'unit', value: '천' })

      if (remainder >= 1000000) {
        // 백만원 단위가 있으면 추가
        const million = Math.floor(remainder / 1000000)
        parts.push({ type: 'number', value: million.toString() })
        parts.push({ type: 'unit', value: '백만원' })
      } else {
        parts.push({ type: 'unit', value: '만원' })
      }

      return { parts }
    }

    if (value >= 1000000) {
      // 백만 이상
      const million = Math.floor(value / 1000000)
      const remainder = value % 1000000

      parts.push({ type: 'number', value: million.toString() })

      if (remainder >= 100000) {
        const hundredThousand = Math.floor(remainder / 100000)
        parts.push({ type: 'unit', value: '백' })
        parts.push({ type: 'number', value: hundredThousand.toString() })
        parts.push({ type: 'unit', value: '십만원' })
      } else {
        parts.push({ type: 'unit', value: '백만원' })
      }
      return { parts }
    }

    if (value >= 100000) {
      // 십만 이상
      const tenThousand = Math.floor(value / 100000)
      parts.push({ type: 'number', value: tenThousand.toString() })
      parts.push({ type: 'unit', value: '십만원' })
      return { parts }
    }

    // 기본값
    parts.push({ type: 'number', value: '1' })
    parts.push({ type: 'unit', value: '백만원' })
    return { parts }
  }

  const handleDecrease = (amount: number) => {
    const newBudget = Math.max(100000, budget - amount)
    setBudget(newBudget)
    updateStep2({ monthlyBudget: newBudget })
  }

  const handleIncrease = (amount: number) => {
    const newBudget = Math.min(1000000000, budget + amount) // 최대 10억
    setBudget(newBudget)
    updateStep2({ monthlyBudget: newBudget })
  }

  // 직접 입력 모드 시작
  const handleStartEdit = () => {
    setIsEditing(true)
    // 백만원 단위로 입력 (예: 1백만원 = 1, 1천만원 = 10)
    const millionUnits = Math.round(budget / 1000000)
    setInputValue(millionUnits.toString())
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  // 직접 입력 완료
  const handleEndEdit = () => {
    if (inputValue !== '') {
      const numValue = parseInt(inputValue, 10) || 0
      // 백만원 단위로 입력받음
      const newBudget = Math.max(100000, Math.min(1000000000, numValue * 1000000))
      setBudget(newBudget)
      updateStep2({ monthlyBudget: newBudget })
    }
    setIsEditing(false)
    setInputValue('')
  }

  // 입력 처리
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, '')
    setInputValue(value)
  }

  // 키보드 이벤트 처리
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleEndEdit()
    } else if (e.key === 'Escape') {
      setIsEditing(false)
      setInputValue('')
    }
  }

  const { parts } = formatBudgetKorean(budget)

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex min-h-[calc(100vh-80px-120px)] flex-col items-center justify-center py-8 sm:py-12 md:py-16">
        <div className="w-full max-w-[950px] px-2 sm:px-4 lg:px-8">
          {/* 타이틀 */}
          <h1 className="mb-10 text-center text-2xl leading-tight font-semibold tracking-tight text-neutral-800 sm:mb-14 sm:text-3xl sm:leading-snug sm:tracking-[-0.5px] md:mb-16 md:text-4xl lg:mb-20 lg:text-[40px] lg:leading-[1.3] lg:tracking-[-1px]">
            월 광고 예산을 알려주세요
          </h1>

          {/* 예산 입력 컨트롤 */}
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-5 lg:gap-6">
            {/* 감소 버튼 그룹 */}
            <div className="flex gap-2 sm:gap-3">
              <button
                onClick={() => handleDecrease(10000000)}
                className="flex items-center gap-2.5 rounded-full border border-neutral-200 bg-white px-3 py-2.5 transition-colors hover:border-gray-400 hover:shadow-md sm:gap-2 sm:px-4 sm:py-3 lg:gap-2.5 lg:px-[18px] lg:py-[18px]"
              >
                <Minus className="h-4 w-4 text-neutral-800 sm:h-5 sm:w-5 lg:h-6 lg:w-6" />
                <span className="text-sm text-neutral-800 sm:text-base">1천</span>
              </button>
              <button
                onClick={() => handleDecrease(1000000)}
                className="flex items-center gap-2.5 rounded-full border border-neutral-200 bg-white px-3 py-2.5 transition-colors hover:border-gray-400 hover:shadow-md sm:gap-2 sm:px-4 sm:py-3 lg:gap-2.5 lg:px-[18px] lg:py-[18px]"
              >
                <Minus className="h-4 w-4 text-neutral-800 sm:h-5 sm:w-5 lg:h-6 lg:w-6" />
                <span className="text-sm text-neutral-800 sm:text-base">1백</span>
              </button>
            </div>

            {/* 현재 예산 표시 - 클릭하여 직접 입력 가능 */}
            <div className="relative">
              <div
                className="min-w-[140px] cursor-pointer rounded-[12px] border-[2px] border-neutral-800 bg-white px-4 py-3 transition-all hover:shadow-md sm:min-w-[180px] sm:px-6 sm:py-4 md:min-w-[220px] md:px-8 md:py-5 lg:min-w-[280px] lg:px-10"
                onClick={() => !isEditing && handleStartEdit()}
              >
                {isEditing ? (
                  <div className="flex items-baseline justify-center gap-1">
                    <input
                      ref={inputRef}
                      type="text"
                      value={inputValue}
                      onChange={handleInputChange}
                      onBlur={handleEndEdit}
                      onKeyDown={handleKeyDown}
                      className="w-20 bg-transparent text-center text-base font-semibold outline-none sm:w-24 sm:text-xl md:w-28 md:text-2xl lg:w-32 lg:text-[28px]"
                      autoFocus
                    />
                    <span className="text-base font-light text-gray-600 sm:text-xl md:text-2xl lg:text-[28px]">
                      백만 원
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="flex items-end justify-center gap-1">
                      {parts.map((part, index) => (
                        <span
                          key={index}
                          className={`${
                            part.type === 'number'
                              ? 'text-lg leading-[1.3] font-semibold text-neutral-800 sm:text-xl md:text-2xl lg:text-[32px]'
                              : 'text-base leading-[1.4] font-light text-gray-600 sm:text-lg md:text-xl lg:text-[28px]'
                          }`}
                        >
                          {part.value}
                        </span>
                      ))}
                    </div>
                    {/* 클릭 가이드 */}
                    <div className="mt-1 text-[10px] text-gray-400 sm:text-xs">
                      클릭하여 직접 입력
                    </div>
                  </div>
                )}
              </div>

              {/* 계산된 값 표시 - input 박스 하단에 위치 */}
              {isEditing && inputValue && parseInt(inputValue) >= 10 && (
                <div className="absolute left-1/2 mt-2 -translate-x-1/2 transform text-xs whitespace-nowrap text-gray-500">
                  ={' '}
                  {(() => {
                    const value = parseInt(inputValue)
                    if (value >= 100) {
                      // 1억 이상 (100백만원 이상)
                      const billions = Math.floor(value / 100)
                      const tenMillions = Math.floor((value % 100) / 10)
                      if (tenMillions > 0) {
                        return `${billions}억 ${tenMillions}천만원`
                      } else {
                        return `${billions}억원`
                      }
                    } else {
                      // 1천만원 이상 1억 미만 (10백만원 이상 100백만원 미만)
                      const tenMillions = Math.floor(value / 10)
                      return `${tenMillions}천만원`
                    }
                  })()}
                </div>
              )}
            </div>

            {/* 증가 버튼 그룹 */}
            <div className="flex gap-2 sm:gap-3">
              <button
                onClick={() => handleIncrease(1000000)}
                className="flex items-center gap-2.5 rounded-full border border-neutral-200 bg-white px-3 py-2.5 transition-colors hover:border-gray-400 hover:shadow-md sm:gap-2 sm:px-4 sm:py-3 lg:gap-2.5 lg:px-[18px] lg:py-[18px]"
              >
                <Plus className="h-4 w-4 text-neutral-800 sm:h-5 sm:w-5 lg:h-6 lg:w-6" />
                <span className="text-sm text-neutral-800 sm:text-base">1백</span>
              </button>
              <button
                onClick={() => handleIncrease(10000000)}
                className="flex items-center gap-2.5 rounded-full border border-neutral-200 bg-white px-3 py-2.5 transition-colors hover:border-gray-400 hover:shadow-md sm:gap-2 sm:px-4 sm:py-3 lg:gap-2.5 lg:px-[18px] lg:py-[18px]"
              >
                <Plus className="h-4 w-4 text-neutral-800 sm:h-5 sm:w-5 lg:h-6 lg:w-6" />
                <span className="text-sm text-neutral-800 sm:text-base">1천</span>
              </button>
            </div>
          </div>
        </div>
      </main>
      <WizardNavigation />
    </div>
  )
}
