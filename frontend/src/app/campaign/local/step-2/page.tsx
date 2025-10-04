'use client'

import { useEffect, useState, useRef } from 'react'
import { Minus, Plus } from 'lucide-react'
import { useLocalCampaignStore } from '@/stores/local-campaign-store'
import { WizardHeader } from '@/app/(user)/campaign/local/_source/components/wizard-header'
import { WizardNavigation } from '@/app/(user)/campaign/local/_source/components/wizard-navigation'

export default function LocalCampaignStep2Page() {
  const { step2, updateStep2, setCurrentStep } = useLocalCampaignStore()
  const [budget, setBudget] = useState(step2.monthlyBudget)
  const [isEditing, setIsEditing] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setCurrentStep(2)
  }, [setCurrentStep])

  // 예산을 한글 단위로 표시하는 함수
  const formatBudgetKorean = (value: number): { number: string; unit: string } => {
    if (value >= 100000000) {
      // 1억 이상
      const billion = Math.floor(value / 100000000)
      const remainder = value % 100000000
      if (remainder === 0) {
        return { number: billion.toString(), unit: '억원' }
      } else if (remainder % 10000000 === 0) {
        const tenMillion = remainder / 10000000
        return { number: `${billion}억 ${tenMillion}천만`, unit: '원' }
      } else if (remainder % 1000000 === 0) {
        const million = remainder / 1000000
        return { number: `${billion}억 ${million}백만`, unit: '원' }
      }
    }

    if (value >= 10000000) {
      // 천만 이상
      const tenMillion = Math.floor(value / 10000000)
      const remainder = value % 10000000
      if (remainder === 0) {
        return { number: tenMillion.toString(), unit: '천만원' }
      } else if (remainder % 1000000 === 0) {
        const million = remainder / 1000000
        return { number: `${tenMillion}천 ${million}백만`, unit: '원' }
      }
    }

    if (value >= 1000000) {
      // 백만 이상
      const million = Math.floor(value / 1000000)
      const remainder = value % 1000000
      if (remainder === 0) {
        return { number: million.toString(), unit: '백만원' }
      } else if (remainder % 100000 === 0) {
        const hundredThousand = remainder / 100000
        return { number: `${million}백 ${hundredThousand}십만`, unit: '원' }
      }
    }

    if (value >= 100000) {
      // 십만 이상
      const tenThousand = Math.floor(value / 100000)
      return { number: tenThousand.toString(), unit: '십만원' }
    }

    // 기본값
    return { number: '1', unit: '백만원' }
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

  const { number, unit } = formatBudgetKorean(budget)

  // 단위를 분리하여 표시
  const displayUnit = unit.replace('원', '')
  const showWon = unit.includes('원') && !unit.endsWith('만원') && !unit.endsWith('억원')

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px-120px)] py-8">
        <div className="w-full max-w-[800px] px-4 sm:px-6 lg:px-8">
          {/* 타이틀 */}
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-semibold text-neutral-800 text-center mb-10 sm:mb-14 md:mb-16 lg:mb-20 leading-tight sm:leading-snug lg:leading-[1.3] tracking-tight sm:tracking-[-0.5px] lg:tracking-[-1px]">
            월 광고 예산을 알려주세요
          </h1>

          {/* 예산 입력 컨트롤 */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5 lg:gap-6">
            {/* 감소 버튼 그룹 */}
            <div className="flex gap-2 sm:gap-3">
              <button
                onClick={() => handleDecrease(10000000)}
                className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5 px-3 sm:px-4 lg:px-[18px] py-2.5 sm:py-3 lg:py-[18px] bg-white border border-neutral-200 rounded-full hover:border-gray-300 transition-colors"
              >
                <Minus className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 text-neutral-800" />
                <span className="text-neutral-800 text-sm sm:text-base">1천</span>
              </button>
              <button
                onClick={() => handleDecrease(1000000)}
                className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5 px-3 sm:px-4 lg:px-[18px] py-2.5 sm:py-3 lg:py-[18px] bg-white border border-neutral-200 rounded-full hover:border-gray-300 transition-colors"
              >
                <Minus className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 text-neutral-800" />
                <span className="text-neutral-800 text-sm sm:text-base">1백</span>
              </button>
            </div>

            {/* 현재 예산 표시 - 클릭하여 직접 입력 가능 */}
            <div className="relative">
              <div
                className="px-4 sm:px-6 md:px-8 lg:px-10 py-3 sm:py-4 md:py-5 bg-white border-[1.5px] border-neutral-800 rounded-[12px] min-w-[140px] sm:min-w-[180px] md:min-w-[220px] lg:min-w-[280px] cursor-pointer hover:shadow-md transition-all"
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
                      className="text-center outline-none bg-transparent text-base sm:text-xl md:text-2xl lg:text-[28px] font-semibold w-20 sm:w-24 md:w-28 lg:w-32"
                      autoFocus
                    />
                    <span className="text-base sm:text-xl md:text-2xl lg:text-[28px] font-light text-gray-600">백만 원</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="flex items-end justify-center gap-1">
                      <span className="text-lg sm:text-xl md:text-2xl lg:text-[32px] font-semibold text-neutral-800 leading-[1.3]">
                        {number}
                      </span>
                      <span className="text-base sm:text-lg md:text-xl lg:text-[28px] font-light text-neutral-800 leading-[1.4]">
                        {displayUnit}
                      </span>
                      {showWon && (
                        <span className="text-base sm:text-lg md:text-xl lg:text-[28px] font-light text-neutral-800 leading-[1.4]">
                          원
                        </span>
                      )}
                    </div>
                    {/* 클릭 가이드 */}
                    <div className="text-[10px] sm:text-xs text-gray-400 mt-1">
                      클릭하여 직접 입력
                    </div>
                  </div>
                )}
              </div>

              {/* 계산된 값 표시 - input 박스 하단에 위치 */}
              {isEditing && inputValue && parseInt(inputValue) >= 10 && (
                <div className="absolute left-1/2 transform -translate-x-1/2 mt-2 text-xs text-gray-500 whitespace-nowrap">
                  = {(() => {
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
                className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5 px-3 sm:px-4 lg:px-[18px] py-2.5 sm:py-3 lg:py-[18px] bg-white border border-neutral-200 rounded-full hover:border-gray-300 transition-colors"
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 text-neutral-800" />
                <span className="text-neutral-800 text-sm sm:text-base">1백</span>
              </button>
              <button
                onClick={() => handleIncrease(10000000)}
                className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5 px-3 sm:px-4 lg:px-[18px] py-2.5 sm:py-3 lg:py-[18px] bg-white border border-neutral-200 rounded-full hover:border-gray-300 transition-colors"
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 text-neutral-800" />
                <span className="text-neutral-800 text-sm sm:text-base">1천</span>
              </button>
            </div>
          </div>

        </div>
      </main>

      {/* Navigation */}
      <WizardNavigation />
    </div>
  )
}