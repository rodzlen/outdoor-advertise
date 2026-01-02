'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { AICampaignReport } from '@/types/entities'

interface AIAnalysisReportProps {
  report: AICampaignReport
}

export function AIAnalysisReport({ report }: AIAnalysisReportProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const fullText = report.aiAnalysis?.summary || ''

  return (
    <div className="relative space-y-3 sm:space-y-4 lg:space-y-6">
      {/* AI 분석 리포트 섹션 */}
      <div className="w-full rounded-xl bg-neutral-50 p-3 sm:rounded-2xl sm:p-4 md:p-5 lg:rounded-[20px] lg:p-6">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex cursor-pointer items-center gap-2"
        >
          <h2 className="text-sm leading-tight font-semibold tracking-tight text-neutral-800 sm:text-base sm:leading-snug sm:tracking-[-0.3px] md:text-lg md:tracking-[-0.4px] lg:text-[20px] lg:leading-[1.4] lg:tracking-[-0.5px]">
            AI 캠페인 분석 리포트
          </h2>
          {isExpanded ? (
            <ChevronUp className="h-5 w-5 text-neutral-800" />
          ) : (
            <ChevronDown className="h-5 w-5 text-neutral-800" />
          )}
        </button>

        {isExpanded && (
          <p className="mt-3 text-xs leading-relaxed tracking-[-0.1px] break-words whitespace-pre-line text-neutral-600 sm:text-[13px] sm:leading-[1.45] sm:tracking-[-0.2px] md:text-sm md:tracking-[-0.3px] lg:text-[16px] lg:leading-[1.5] lg:tracking-[-0.4px]">
            {fullText}
          </p>
        )}
      </div>
    </div>
  )
}
