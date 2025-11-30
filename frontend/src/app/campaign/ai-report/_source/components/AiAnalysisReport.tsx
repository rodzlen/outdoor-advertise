'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { AICampaignReport } from '@/types/entities'

interface AIAnalysisReportProps {
  report: AICampaignReport
}

export function AIAnalysisReport({ report }: AIAnalysisReportProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  
  // Figma 디자인의 AI 분석 텍스트를 조합
  const analysisText = ``
  const fullText = report.aiAnalysis?.summary || analysisText
  
  // 텍스트가 충분히 긴 경우에만 토글 표시 (300자 기준)
  const shouldShowToggle = fullText.length > 300
  
  // 표시할 텍스트
  const displayText = isExpanded || !shouldShowToggle 
    ? fullText 
    : fullText.slice(0, 300) + '...'

  return (
    <div className="relative space-y-3 sm:space-y-4 lg:space-y-6">
      {/* AI 분석 리포트 섹션 */}
      <div className="w-full rounded-xl bg-neutral-50 p-3 sm:rounded-2xl sm:p-4 md:p-5 lg:rounded-[20px] lg:p-6">
        <h2 className="mb-2 text-sm leading-tight font-semibold tracking-tight text-neutral-800 sm:mb-2.5 sm:text-base sm:leading-snug sm:tracking-[-0.3px] md:text-lg md:tracking-[-0.4px] lg:mb-3 lg:text-[20px] lg:leading-[1.4] lg:tracking-[-0.5px]">
          AI 캠페인 분석 리포트
        </h2>
        <div className="relative">
          <p className="text-xs leading-relaxed tracking-[-0.1px] break-words whitespace-pre-line text-neutral-600 sm:text-[13px] sm:leading-[1.45] sm:tracking-[-0.2px] md:text-sm md:tracking-[-0.3px] lg:text-[16px] lg:leading-[1.5] lg:tracking-[-0.4px]">
            {displayText}
          </p>
          
          {shouldShowToggle && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="mt-3 flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors sm:text-sm"
            >
              {isExpanded ? (
                <>
                  접기 <ChevronUp className="h-4 w-4" />
                </>
              ) : (
                <>
                  더보기 <ChevronDown className="h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
