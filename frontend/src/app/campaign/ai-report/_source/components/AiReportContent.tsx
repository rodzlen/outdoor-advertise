'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
// TODO: Mock API 제거로 인해 임시 주석 처리 - 백엔드 준비되면 복원 필요
// import { aiCampaignReportService } from '@/lib/api/services/ai-campaign-report-service'
import { CampaignLayout } from '@/app/campaign/_source/components/campaign-layout/CampaignLayout'
import type { CampaignFeatures } from '@/types/campaign'
import { useModal } from '@/components/ui/modal-v2/hooks/use-modal'
import { MediaFilters } from '@/app/campaign/_source/components/media-showcase/MediaFilters'
import { ErrorState } from '@/components/ui/error-state'
import { LoadingState } from '@/components/ui/loading-state'
import { AIAnalysisReport } from './AiAnalysisReport'
import { MediaEditControls } from '@/components/@campaign/MediaEditControls'
import { MapViewSection } from './MapViewSection'
import { FloatingActionBar } from './FloatingActionBar'
import { MediaCard } from '@/components/MediaCard'
import type { Media, MediaCategory } from '@/types/entities'

export function AIReportContent() {
  const searchParams = useSearchParams()
  const reportId = searchParams.get('id')
  const {
    report,
    isLoading,
    error,
    setReport,
    setLoading,
    setError,
    isMapExpanded,
    campaignName,
    selectedCategory,
    setSelectedCategory,
    mediaQuantities,
    updateMediaQuantity,
    deletedMediaIds,
    isEditMode,
    deleteMedia,
    canDeleteMedia,
  } = useAICampaignReportStore()
  const [mediaList, setMediaList] = useState<Media[]>([])

  useEffect(() => {
    if (reportId) {
      loadReport(reportId)
    } else {
      // 테스트용: reportId가 없으면 Mock 데이터 생성
      createMockReport()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportId])

  useEffect(() => {
    // 미디어 데이터 가져오기
    if (report) {
      fetchMediaData()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report, deletedMediaIds])

  const loadReport = async (id: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/ai-campaign-reports/${id}`)

      if (!response.ok) {
        throw new Error('Failed to fetch report')
      }

      const result = await response.json()
      setReport(result.data)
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

      // 테스트용 Mock 데이터로 리포트 생성
      const response = await fetch('/api/ai-campaign-reports/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          campaignName: '여름 프로모션 캠페인',
          prompt: '20-30대 여성을 타겟으로 한 여름 시즌 패션 브랜드 홍보',
          region: ['강남구', '서초구', '마포구'],
          startDate: '2024-07-01',
          endDate: '2024-08-31',
          budget: 30000000,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate report')
      }

      const result = await response.json()
      setReport(result.data)
    } catch (err) {
      setError('Mock 리포트 생성에 실패했습니다.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchMediaData = async () => {
    try {
      const response = await fetch('/api/media')
      const data = await response.json()
      if (data.data && report) {
        // 추천된 미디어만 필터링
        const filteredMedia: Media[] = data.data.filter(
          (media: Media) =>
            report.recommendedMedia.some((rec) => rec.mediaId === media.id) &&
            !deletedMediaIds.has(media.id)
        )
        setMediaList(filteredMedia)
      }
    } catch (error) {
      console.error('Failed to fetch media:', error)
    }
  }

  if (isLoading) {
    return <LoadingState message="AI 분석 중입니다..." fullScreen variant="primary" />
  }

  if (error) {
    return (
      <ErrorState
        title="리포트를 불러올 수 없습니다"
        message={error}
        onRetry={() => window.location.reload()}
        className="min-h-screen"
      />
    )
  }

  if (!report) {
    return null
  }

  // 캠페인 기능 설정
  const campaignFeatures: CampaignFeatures = {
    // 기능 토글
    enableEdit: false,
    enableInquiry: true,
    enableAnalysis: true,
    enableComments: false,
    enableHistory: false,
    enableMap: true,
    enableMediaManagement: true,
    enableExport: true,

    // 뷰 설정
    viewMode: 'ai-report',
    userRole: 'owner',

    // 권한 설정
    canEdit: false,
    canDelete: false,
    canInquire: true,
    canComment: false,
    canExport: true,
  }

  // 상태 표시 컴포넌트
  const StatusBadge = () => {
    const getStatusColor = (status: typeof report.status) => {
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

    const getStatusText = (status: typeof report.status) => {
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
      <span
        className={`rounded-full border px-2 py-1 text-[10px] font-normal tracking-tight sm:px-3 sm:py-1.5 sm:text-xs sm:tracking-[-0.2px] lg:px-4 lg:py-2.5 lg:text-sm lg:tracking-[-0.35px] ${getStatusColor(report.status)}`}
      >
        {getStatusText(report.status)}
      </span>
    )
  }

  return (
    <CampaignLayout mode="ai-report" features={campaignFeatures}>
      <CampaignLayout.Header title={campaignName} subtitle={<StatusBadge />} />

      <CampaignLayout.Content>
        <CampaignLayout.AnalysisSection className="mb-6">
          <AIAnalysisReport report={report} />
        </CampaignLayout.AnalysisSection>

        <div className="relative mt-6 sm:mt-8">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center sm:gap-4">
            <MediaFilters
              filter={{ category: selectedCategory }}
              onFilterChange={(filter) => {
                if (filter.category) {
                  setSelectedCategory(filter.category as MediaCategory)
                } else {
                  setSelectedCategory('all')
                }
              }}
              showSearch={false}
              showPriceRange={false}
              className="flex-1"
            />
            <MediaEditControls />
          </div>
        </div>

        <div
          className={`flex flex-col ${isMapExpanded ? '' : 'lg:flex-row xl:flex-row'} mt-4 gap-4 sm:mt-6 sm:gap-5 lg:gap-6 xl:gap-[30px] ${isMapExpanded ? 'h-[calc(100vh-250px)] sm:h-[calc(100vh-300px)] lg:h-[calc(100vh-350px)]' : ''}`}
        >
          {!isMapExpanded && (
            <div className="order-2 flex-1 lg:order-1 lg:flex-[1] xl:order-1 xl:flex-[1]">
              <CampaignLayout.MediaSection title="">
                <div className="relative">
                  {/* 카테고리 필터링 */}
                  {(() => {
                    const filteredMedia = mediaList.filter((media) => {
                      if (selectedCategory === 'all') return true
                      return media.category === selectedCategory
                    })

                    if (filteredMedia.length === 0) {
                      return (
                        <div className="py-8 text-center text-sm text-gray-500 sm:py-10 sm:text-base lg:py-12">
                          선택된 카테고리에 해당하는 추천 매체가 없습니다.
                        </div>
                      )
                    }

                    return (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-2 lg:gap-5 xl:grid-cols-2 xl:gap-6 2xl:grid-cols-3">
                        {filteredMedia.map((media) => {
                          const quantity = mediaQuantities[media.id] || 1

                          return (
                            <MediaCard
                              key={media.id}
                              variant="ai-report"
                              media={{
                                id: media.id,
                                name: media.name,
                                imageUrl: media.imageUrl,
                                price: media.price,
                                priceUnit: media.priceUnit,
                                exposureInfo: media.exposureInfo,
                                location: media.location,
                                category: media.category,
                                quantity,
                              }}
                              isEditMode={isEditMode}
                              canDelete={canDeleteMedia()}
                              onDelete={(id) => deleteMedia(id)}
                              showPrice={true}
                              showQuantity={true}
                              minQuantity={1}
                              maxQuantity={12}
                              quantityDisabled={report.status !== 'planning'}
                              onQuantityChange={updateMediaQuantity}
                              onImageClick={(uri) => {
                                if (!isEditMode)
                                  window.location.href = `/media-detail/${uri}?type=${media.category}`
                              }}
                            />
                          )
                        })}
                      </div>
                    )
                  })()}
                </div>
              </CampaignLayout.MediaSection>
            </div>
          )}
          <div
            className={`${isMapExpanded ? 'h-full w-full' : 'order-1 lg:order-2 lg:flex-[1] xl:order-2 xl:flex-[1]'}`}
          >
            {isMapExpanded ? (
              // 지도 확장 시 MapSection 래퍼 없이 직접 렌더링
              <MapViewSection report={report} />
            ) : (
              // 일반 모드에서는 MapSection 래퍼 사용
              <CampaignLayout.MapSection title="">
                <MapViewSection report={report} />
              </CampaignLayout.MapSection>
            )}
          </div>
        </div>
      </CampaignLayout.Content>

      <CampaignLayout.Actions>
        <FloatingActionBar report={report} mediaData={mediaList} />
      </CampaignLayout.Actions>
    </CampaignLayout>
  )
}
