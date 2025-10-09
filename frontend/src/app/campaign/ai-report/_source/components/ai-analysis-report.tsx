'use client'

import type { AICampaignReport } from '@/types/entities'

interface AIAnalysisReportProps {
  report: AICampaignReport
}

import { useModal } from '@/components/ui/modal-v2/hooks/use-modal'
export function AIAnalysisReport({ report }: AIAnalysisReportProps) {
  // Figma 디자인의 AI 분석 텍스트를 조합
  const analysisText = `이번 캠페인의 타겟인 20~30대 직장인은 출퇴근 동선에서 반복 노출되는 광고에 민감하게 반응하며, 강남·역삼·선릉역의 해당 유입 비중은 약 58%에 달합니다. 또한, 교통 광고 노출 후 평균 24.5%가 브랜드 검색이나 방문으로 이어진다는 통계가 있습니다.
이를 바탕으로 지하철 강남역 11번 출구 승강장 및 환승 통로, 선릉역 테헤란로 방향 버스정류장, 그리고 타겟층의 주거 밀집 지역의 엘리베이터 매체를 추천드립니다.`

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const formatBudget = (budget: number): string => {
    if (budget >= 100000000) {
      return `${(budget / 100000000).toFixed(1)}억원`
    }
    if (budget >= 10000000) {
      return `${Math.floor(budget / 10000000)}천만원`
    }
    if (budget >= 1000000) {
      return `${Math.floor(budget / 1000000)}백만원`
    }
    if (budget >= 10000) {
      return `${Math.floor(budget / 10000)}만원`
    }
    return `${budget.toLocaleString()}원`
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  return (
    <div className="relative space-y-3 sm:space-y-4 lg:space-y-6">
      {/* AI 분석 리포트 섹션 */}
      <div className="bg-neutral-50 rounded-xl sm:rounded-2xl lg:rounded-[20px] p-3 sm:p-4 md:p-5 lg:p-6 max-w-[1760px]">
        <h2 className="text-sm sm:text-base md:text-lg lg:text-[20px] font-semibold text-neutral-800 mb-2 sm:mb-2.5 lg:mb-3 tracking-tight sm:tracking-[-0.3px] md:tracking-[-0.4px] lg:tracking-[-0.5px] leading-tight sm:leading-snug lg:leading-[1.4]">
          AI 캠페인 분석 리포트
        </h2>
        <p className="text-xs sm:text-[13px] md:text-sm lg:text-[16px] text-neutral-600 leading-relaxed sm:leading-[1.45] lg:leading-[1.5] tracking-[-0.1px] sm:tracking-[-0.2px] md:tracking-[-0.3px] lg:tracking-[-0.4px] whitespace-pre-line break-words">
          {report.aiAnalysis?.summary || analysisText}
        </p>
      </div>
    </div>
  )
}