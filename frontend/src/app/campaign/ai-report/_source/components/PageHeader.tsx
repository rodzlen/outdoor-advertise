'use client'

import type { AICampaignReport } from '@/types/entities'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'

interface PageHeaderProps {
  report: AICampaignReport
}
import { useModal } from '@/components/ui/modal-v2/hooks/use-modal'

export function PageHeader({ report }: PageHeaderProps) {
  const { campaignName } = useAICampaignReportStore()
  const getStatusColor = (status: AICampaignReport['status']) => {
    switch (status) {
      case 'planning':
        return 'border-neutral-200 text-neutral-600'
      case 'inquiring':
        return 'border-orange-400 text-orange-600'
      case 'active':
        return 'border-green-500 text-green-600'
      case 'completed':
        return 'border-gray-400 text-gray-500'
      default:
        return 'border-neutral-200 text-neutral-600'
    }
  }

  const getStatusText = (status: AICampaignReport['status']) => {
    switch (status) {
      case 'planning':
        return '계획 중'
      case 'inquiring':
        return '문의 중'
      case 'active':
        return '진행 중'
      case 'completed':
        return '종료'
      default:
        return status
    }
  }

  return (
    <div className="bg-white">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 md:px-10 lg:px-16 xl:px-20 py-4 sm:py-6 md:py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
          <h1 className="text-[20px] sm:text-[24px] md:text-[28px] lg:text-[32px] font-semibold text-neutral-800 tracking-[-0.8px] leading-[1.4]">
            {campaignName}
          </h1>
          <span className={`px-3 sm:px-4 py-1.5 sm:py-2.5 rounded-[100px] border text-[12px] sm:text-[14px] font-normal tracking-[-0.35px] ${getStatusColor(report.status)}`}>
            {getStatusText(report.status)}
          </span>
        </div>
      </div>
    </div>
  )
}