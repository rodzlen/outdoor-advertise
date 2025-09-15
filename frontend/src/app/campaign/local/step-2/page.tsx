'use client'

import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { useLocalCampaignStore } from '@/stores/local-campaign-store'
import { WizardHeader } from '@/components/campaign/local/wizard-header'
import { WizardNavigation } from '@/components/campaign/local/wizard-navigation'

export default function LocalCampaignStep2Page() {
  const { step2, updateStep2, setCurrentStep } = useLocalCampaignStore()
  const [budget, setBudget] = useState(step2.monthlyBudget)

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


  const { number, unit } = formatBudgetKorean(budget)

  // 단위를 분리하여 표시
  const displayUnit = unit.replace('원', '')
  const showWon = unit.includes('원') && !unit.endsWith('만원') && !unit.endsWith('억원')

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <WizardHeader />

      {/* Main Content */}
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px-120px)]">
        <div className="w-full max-w-[800px] px-4">
          {/* 타이틀 */}
          <h1 className="text-[40px] font-semibold text-[#111111] text-center mb-20 leading-[1.3]">
            월 광고 예산을 알려주세요
          </h1>

          {/* 예산 입력 컨트롤 */}
          <div className="flex items-center justify-center gap-5">
            {/* 감소 버튼 그룹 */}
            <div className="flex gap-3">
              <button
                onClick={() => handleDecrease(10000000)}
                className="flex items-center gap-2.5 px-[18px] py-[18px] bg-white border border-[#e5e5ec] rounded-[100px] hover:border-gray-300 transition-colors"
              >
                <Minus className="w-6 h-6 text-[#111111]" />
                <span className="text-[#111111] text-base">1천</span>
              </button>
              <button
                onClick={() => handleDecrease(1000000)}
                className="flex items-center gap-2.5 px-[18px] py-[18px] bg-white border border-[#e5e5ec] rounded-[100px] hover:border-gray-300 transition-colors"
              >
                <Minus className="w-6 h-6 text-[#111111]" />
                <span className="text-[#111111] text-base">1백</span>
              </button>
            </div>

            {/* 현재 예산 표시 */}
            <div className="px-10 py-5 bg-white border-[1.5px] border-[#111111] rounded-[12px] min-w-[200px]">
              <div className="flex items-end justify-center gap-1">
                <span className="text-[32px] font-semibold text-[#111111] leading-[1.3]">
                  {number}
                </span>
                <span className="text-[28px] font-light text-[#111111] leading-[1.4]">
                  {displayUnit}
                </span>
                {showWon && (
                  <span className="text-[28px] font-light text-[#111111] leading-[1.4]">
                    원
                  </span>
                )}
              </div>
            </div>

            {/* 증가 버튼 그룹 */}
            <div className="flex gap-3">
              <button
                onClick={() => handleIncrease(1000000)}
                className="flex items-center gap-2.5 px-[18px] py-[18px] bg-white border border-[#e5e5ec] rounded-[100px] hover:border-gray-300 transition-colors"
              >
                <Plus className="w-6 h-6 text-[#111111]" />
                <span className="text-[#111111] text-base">1백</span>
              </button>
              <button
                onClick={() => handleIncrease(10000000)}
                className="flex items-center gap-2.5 px-[18px] py-[18px] bg-white border border-[#e5e5ec] rounded-[100px] hover:border-gray-300 transition-colors"
              >
                <Plus className="w-6 h-6 text-[#111111]" />
                <span className="text-[#111111] text-base">1천</span>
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