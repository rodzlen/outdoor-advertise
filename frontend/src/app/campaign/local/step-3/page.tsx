'use client'

import { useEffect, useState } from 'react'
import { useLocalCampaignStore } from '@/stores/local-campaign-store'
import { WizardHeader } from '@/components/campaign/local/wizard-header'
import { WizardNavigation } from '@/components/campaign/local/wizard-navigation'

export default function LocalCampaignStep3Page() {
  const { step1, step2, step3, updateStep3, setCurrentStep } = useLocalCampaignStore()
  const [aiPrompt, setAiPrompt] = useState(step3.aiPrompt)

  useEffect(() => {
    setCurrentStep(3)
  }, [setCurrentStep])

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    if (value.length <= 500) {
      setAiPrompt(value)
      updateStep3({ aiPrompt: value })
    }
  }

  const handleSubmit = async () => {
    // 모든 위자드 데이터를 수집하여 AI 리포트 페이지로 전달
    // TODO: 실제 구현 시 로그인 체크 추가
    console.log('Local Campaign Data:', {
      step1: step1,
      step2: step2,
      step3: { ...step3, aiPrompt }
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
        <div className="w-full max-w-[800px] px-4">
          {/* 타이틀 */}
          <h1 className="text-[40px] font-semibold text-[#111111] text-center mb-3 leading-[1.3]">
            광고 목적에 대해 알려주세요
          </h1>
          <p className="text-[20px] text-[#555555] text-center mb-12">
            AI가 캠페인 플래닝을 도와드립니다
          </p>

          {/* AI 프롬프트 입력 영역 */}
          <div className="flex justify-center">
            <div className="relative w-[618px]">
              <textarea
                value={aiPrompt}
                onChange={handleTextChange}
                placeholder="e.g.) 회신제품 런칭을 위한 브랜드 인지도 향상이 목적입니다. 20-30대 직장인을 타겟으로 하며, 지하철역이나 버스정류장 등 대중교통 이용객이 많은 곳에 광고를 집행하고 싶습니다. 깔끔하고 모던한 디자인을 선호합니다."
                className={`w-full h-[300px] px-4 py-4 bg-white border rounded-[20px] text-base text-[#111111] placeholder-[#999999] resize-none transition-colors leading-[1.5] ${
                  aiPrompt ? 'border-[#e5e5ec]' : 'border-[#e5e5ec] hover:bg-[#f7f7fb] focus:border-[#111111] focus:hover:bg-white'
                }`}
                style={{ outline: 'none' }}
              />
              {/* 글자 수 카운터 (옵션) */}
              <div className="absolute bottom-4 right-4 text-sm text-[#999999]">
                {aiPrompt.length}/500
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Navigation */}
      <WizardNavigation onSubmit={handleSubmit} />
    </div>
  )
}