'use client'

import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import { aiCampaignReportService } from '@/lib/api/services/ai-campaign-report-service'
import { PageHeader } from './page-header'
import { AIAnalysisReport } from './ai-analysis-report'
import { MediaFilterTabs } from './media-filter-tabs'
import { MediaListSection } from './media-list-section'
import { MapViewSection } from './map-view-section'
import { FloatingActionBar } from './floating-action-bar'

export function AIReportContent() {
  const searchParams = useSearchParams()
  const reportId = searchParams.get('id')
  const { report, isLoading, error, setReport, setLoading, setError, isMapExpanded } = useAICampaignReportStore()

  useEffect(() => {
    if (reportId) {
      loadReport(reportId)
    } else {
      // 테스트용: reportId가 없으면 Mock 데이터 생성
      createMockReport()
    }
  }, [reportId])

  const loadReport = async (id: string) => {
    try {
      setLoading(true)
      const data = await aiCampaignReportService.get(id)
      setReport(data)
    } catch (err) {
      setError('리포트를 불러오는데 실패했습니다.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const createMockReport = async () => {
    try {
      setLoading(true)
      // 테스트용 Mock 데이터
      const mockData = await aiCampaignReportService.generateFromWizard({
        campaignName: '여름 프로모션 캠페인',
        prompt: '20-30대 여성을 타겟으로 한 여름 시즌 패션 브랜드 홍보',
        region: ['강남구', '서초구', '마포구'],
        startDate: '2024-07-01',
        endDate: '2024-08-31',
        budget: 30000000,
      })
      setReport(mockData)
    } catch (err) {
      setError('Mock 리포트 생성에 실패했습니다.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6040B0] mx-auto mb-4"></div>
          <p className="text-gray-600">AI 분석 중입니다...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-[#6040B0] text-white rounded-lg"
          >
            다시 시도
          </button>
        </div>
      </div>
    )
  }

  if (!report) {
    return null
  }

  return (
    <div className="min-h-screen bg-white">
      <PageHeader report={report} />

      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 md:px-10 lg:px-16 xl:px-20 py-4 sm:py-6 md:py-8">
        <AIAnalysisReport report={report} />
        <MediaFilterTabs />

        <div className={`flex flex-col ${isMapExpanded ? '' : 'xl:flex-row'} gap-6 xl:gap-[30px] mt-6 ${isMapExpanded ? 'h-[calc(100vh-350px)]' : ''}`}>
          {!isMapExpanded && (
            <div className="flex-1 order-2 xl:order-1">
              <MediaListSection report={report} />
            </div>
          )}
          <div className={`${isMapExpanded ? 'w-full h-full' : 'order-1 xl:order-2'}`}>
            <MapViewSection report={report} />
          </div>
        </div>
      </div>

      <FloatingActionBar report={report} />
    </div>
  )
}