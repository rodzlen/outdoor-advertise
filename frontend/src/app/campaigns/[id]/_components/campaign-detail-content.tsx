'use client'

import { useState, useEffect, useMemo } from 'react'
import { CampaignLayout } from '@/app/campaign/_source/components/campaign-layout/CampaignLayout'
import { MediaFilters } from '@/app/campaign/_source/components/media-showcase/MediaFilters'
import { FloatingActionBar } from '@/app/campaigns/[id]/_components/floating-action-bar'
import { CampaignMap } from '@/app/campaigns/[id]/_components/campaign-map'
import { MediaCard } from '@/components/MediaCard'
import { MediaEditControls } from '@/components/@campaign/MediaEditControls'
import { AIAnalysisReport } from '@/app/campaigns/[id]/_components/ai-analysis-report'
import { LoadingState } from '@/components/ui/loading-state'
import { ErrorState } from '@/components/ui/error-state'
import { ChangeOptionModal } from '@/components/ui/modal-v2/variants/campaign/change-option-modal'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import type { CampaignFeatures, MediaCategory } from '@/types/campaign'
import type { Media, AICampaignReport } from '@/types/entities'
import { DEFAULT_LOCATIONS } from '@/lib/constants/location'
import { parseKoreanPrice } from '@/lib/utils/price'
import { getPriceUnit, getAdjustedMaxPeriodValue, type PeriodType } from '@/utils/period'
import { useV1CampaignsDeleteDestroy2Mutation } from '@/generated/swagger/CampaignsMediaDelete/CampaignsMediaDelete.query'
import { QUERY_KEY_CAMPAIGNS_DETAIL_API } from '@/generated/swagger/CampaignsDetail/CampaignsDetail.query'
import { useQueryClient } from '@tanstack/react-query'
import { ConfirmModal } from '@/components/ui/modal-v2'
import { useModal } from '@/components/ui/modal-v2/hooks/use-modal'
import Link from 'next/link'

interface CampaignWithMedias {
  id: string
  name: string
  status: 'planning' | 'inquiring' | 'active' | 'completed'
  budget?: number | null
  ai_report?: string // AI 리포트 텍스트 (있으면 AI 생성 캠페인)
  is_owner: boolean // 소유자 여부
  allElements?: Array<{
    media_id: number
    element_name: string
    lat: number
    lon: number
  }> // 모든 요소 데이터 (개별 매체 이름 포함)
  medias: Array<{
    id: string
    campaignItemId: number
    name: string
    type: MediaCategory
    imageUrl?: string
    exposureInfo: string
    monthlyPrice: string
    periodType: string
    periodValue?: number // API의 period_value 필드
    quantity: number
    originPeriodValue?: number // 매체 원래 최소 계약기간 추가
    lat?: number
    lng?: number
    isPackage?: boolean
    options?: Array<{
      option_id: number
      transmission_second: number
      transmission_per_day: number
      price: number
      description?: string | null
      bus_stop?: {
        code: string | null
        name: string
      }
    }>
  }>
}

interface CampaignDetailContentProps {
  campaign: CampaignWithMedias
}

export function CampaignDetailContent({ campaign }: CampaignDetailContentProps) {
  const {
    isMapExpanded,
    selectedCategory,
    setSelectedCategory,
    mediaQuantities,
    updateMediaQuantity,
    deletedMediaIds,
    setReport,
    report,
    campaignName,
    setCampaignName,
    isEditMode,
    setEditMode,
    deleteMedia,
    canDeleteMedia,
    setMediaOptions,
    changedOptions,
  } = useAICampaignReportStore()

  const [mediaList, setMediaList] = useState<Media[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [optionModalState, setOptionModalState] = useState<{
    open: boolean
    mediaId: string
    mediaName: string
    campaignItemId: number
    currentOptionIds?: number[]
    mediaType: MediaCategory
    isPackage?: boolean
    periodType: string
    periodValue: number
  } | null>(null)

  // 삭제 관련
  const queryClient = useQueryClient()
  const deleteConfirmModal = useModal()
  const [deletingMediaId, setDeletingMediaId] = useState<string | null>(null)

  // Delete mutation (모든 Hook을 컴포넌트 상단에 위치)
  const deleteMutation = useV1CampaignsDeleteDestroy2Mutation({
    options: {
      onSuccess: async () => {
        // 삭제 성공 시 store에서 관련 데이터 정리
        if (deletingMediaId) {
          const currentStore = useAICampaignReportStore.getState()

          // changedOptions에서 삭제된 미디어 제거
          if (currentStore.changedOptions[deletingMediaId]) {
            delete currentStore.changedOptions[deletingMediaId]
          }

          // mediaQuantities에서 삭제된 미디어 제거
          if (currentStore.mediaQuantities[deletingMediaId]) {
            delete currentStore.mediaQuantities[deletingMediaId]
          }
        }

        // 짧은 애니메이션 후 즉시 데이터 새로고침
        setTimeout(async () => {
          // 올바른 쿼리 키로 무효화
          await queryClient.invalidateQueries({
            queryKey: QUERY_KEY_CAMPAIGNS_DETAIL_API.V_1_CAMPAIGNS_RETRIEVE({
              campaignId: parseInt(campaign.id),
            }),
          })
          setDeletingMediaId(null)
        }, 200) // 200ms 후 DOM에서 완전 제거
      },
      onError: (error) => {
        console.error('Failed to delete media:', error)
        setDeletingMediaId(null)
        // TODO: 에러 모달 표시
      },
    },
  })

  // 사용 가능한 카테고리 계산 (삭제되지 않은 매체들 기준)
  const availableCategories = useMemo(() => {
    const categories = new Set<MediaCategory | 'all'>()
    categories.add('all') // 전체는 항상 활성화

    const activeMedia = mediaList.filter((media) => !deletedMediaIds.has(media.id))
    activeMedia.forEach((media) => {
      if (media.category) {
        categories.add(media.category)
      }
    })

    return categories
  }, [mediaList, deletedMediaIds])

  useEffect(() => {
    // 캠페인 이름을 store에 설정
    setCampaignName(campaign.name)

    // 캠페인 데이터를 AI Report 형식으로 변환
    const mockReport: AICampaignReport = {
      id: campaign.id,
      campaignName: campaign.name,
      status: campaign.status,
      userPrompt: '',
      conditions: {
        region: [],
        period: {
          startDate: '',
          endDate: '',
        },
        budget: campaign.budget || 0,
      },
      aiAnalysis: {
        summary: '',
        targetAnalysis: '',
        recommendationReason: '',
        expectedEffect: '',
        createdAt: new Date().toISOString(),
      },
      recommendedMedia: campaign.medias.map((m) => ({
        mediaId: m.id,
        quantity: m.quantity || 1,
        reason: '',
      })),
      totalAmount: campaign.budget || 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    setReport(mockReport)

    // 매체 데이터 변환
    const mediaData: Media[] = campaign.medias.map((m) => ({
      id: m.id,
      name: m.name,
      category: m.type as MediaCategory,
      location: {
        lat: m.lat || DEFAULT_LOCATIONS.SEOUL_CENTER.lat,
        lng: m.lng || DEFAULT_LOCATIONS.SEOUL_CENTER.lng,
        address: '',
        district: '',
        city: '서울',
      },
      price: parseKoreanPrice(m.monthlyPrice),
      priceUnit: getPriceUnit(m.periodType as PeriodType),
      periodType: m.periodType as PeriodType,
      periodValue: m.periodValue || m.originPeriodValue || 1, // API의 period_value 사용
      originPeriodValue: m.originPeriodValue, // origin_period_value 값 (매체 원래 최소 계약기간)
      quantity: m.quantity, // MediaCard가 기간 표시용으로 사용
      availability: 'available' as const,
      imageUrl: m.imageUrl,
      specifications: {},
      exposureInfo: m.exposureInfo,
      isPackage: m.isPackage, // isPackage 정보 추가
    }))

    setMediaList(mediaData)
    setIsLoading(false)
  }, [campaign, setReport])

  // 캠페인 상세 페이지 진입 시 편집 모드 해제
  useEffect(() => {
    setEditMode(false)
  }, [campaign.id, setEditMode])

  // 편집 모드 진입 시 현재 매체들의 period_value를 mediaQuantities에 초기화
  useEffect(() => {
    if (isEditMode && mediaList.length > 0) {
      const newQuantities: Record<string, number> = {}

      mediaList.forEach((media) => {
        // 현재 mediaQuantities에 값이 없으면 매체의 periodValue로 초기화
        if (mediaQuantities[media.id] === undefined) {
          newQuantities[media.id] = media.periodValue || 1
        }
      })

      // 새로 초기화할 값들이 있으면 업데이트
      if (Object.keys(newQuantities).length > 0) {
        Object.entries(newQuantities).forEach(([mediaId, value]) => {
          updateMediaQuantity(mediaId, value)
        })
      }
    }
  }, [isEditMode, mediaList, mediaQuantities, updateMediaQuantity])

  // 매체 상세페이지 URL 생성 함수
  const generateMediaDetailUrl = (media: any) => {
    const params = new URLSearchParams()
    // Media 타입에서는 category 필드 사용
    const mediaType = media.category
    params.set('type', mediaType)

    // 버스정류장, 아파트 매체인 경우 isPackage 값에 따라 productType 설정
    if (mediaType === 'busStop' || mediaType === 'apartment') {
      const isPackage = media.isPackage || false
      params.set('productType', isPackage ? 'package' : 'single')
    }

    return `/media-detail/${media.id}?${params.toString()}`
  }

  // CampaignMap에 전달할 데이터 변환 (Hook이므로 조건문 전에 위치)
  const campaignMapData = useMemo(() => {
    // 기존 매체별 마커 (하위 호환성을 위해 유지)
    const transformedMedia = mediaList
      .filter((media) => {
        // 삭제된 매체 제외
        if (deletedMediaIds.has(media.id)) return false
        // 카테고리 필터링 (카드 리스트와 동일)
        if (selectedCategory === 'all') return true
        return media.category === selectedCategory
      })
      .map((media) => {
        // 원본 캠페인 데이터에서 transmission 정보 찾기
        const originalMedia = campaign.medias.find((m) => m.id === media.id)

        return {
          id: media.id,
          name: media.name,
          location: {
            latitude: media.location.lat,
            longitude: media.location.lng,
            address: media.location.address || '',
          },
          category: media.category,
          impressions: {
            daily: parseInt(media.exposureInfo?.match(/\d+/)?.[0] || '0') || 0,
            monthly: (parseInt(media.exposureInfo?.match(/\d+/)?.[0] || '0') || 0) * 30,
          },
          pricing: {
            monthly: media.price,
          },
          images: media.imageUrl ? [media.imageUrl] : undefined,
          isPackage: media.isPackage, // 패키지 상품 정보 추가
          detailUrl: generateMediaDetailUrl(media), // 완전한 URL 추가
          // 캠페인 전용 필드 추가
          transmission_second: originalMedia?.options?.[0]?.transmission_second,
          transmission_per_day: originalMedia?.options?.[0]?.transmission_per_day,
          monthlyPrice: originalMedia?.options?.[0]?.price,
          // 단위 가격 계산을 위한 기간 정보 추가
          period_type: media.periodType,
          period_value: media.originPeriodValue || 1, // 매체 원래 최소 계약기간 사용
        }
      })

    // 모든 요소를 개별 마커로 변환
    const allPointsMarkers = (campaign.allElements || [])
      .filter((element) => {
        // 해당 매체가 삭제되지 않았고, 카테고리 필터에 맞는지 확인
        const media = mediaList.find((m) => parseInt(m.id) === element.media_id)
        if (!media || deletedMediaIds.has(media.id)) return false
        if (selectedCategory === 'all') return true
        return media.category === selectedCategory
      })
      .map((element, index) => {
        const media = mediaList.find((m) => parseInt(m.id) === element.media_id)
        if (!media) return null

        const originalMedia = campaign.medias.find((m) => parseInt(m.id) === element.media_id)

        return {
          id: `${media.id}_${index}`, // 고유 ID 생성 (media_id + index)
          name: element.element_name, // 개별 매체 이름 사용
          location: {
            latitude: element.lat,
            longitude: element.lon,
            address: media.location.address || '',
          },
          category: media.category,
          impressions: {
            daily: parseInt(media.exposureInfo?.match(/\d+/)?.[0] || '0') || 0,
            monthly: (parseInt(media.exposureInfo?.match(/\d+/)?.[0] || '0') || 0) * 30,
          },
          pricing: {
            monthly: media.price,
          },
          images: media.imageUrl ? [media.imageUrl] : undefined,
          isPackage: media.isPackage,
          detailUrl: generateMediaDetailUrl(media),
          // 원본 매체 ID 보존 (클릭 시 매체 식별용)
          originalMediaId: media.id,
          // 캠페인 전용 필드
          transmission_second: originalMedia?.options?.[0]?.transmission_second,
          transmission_per_day: originalMedia?.options?.[0]?.transmission_per_day,
          monthlyPrice: originalMedia?.options?.[0]?.price,
          period_type: media.periodType,
          period_value: media.originPeriodValue || 1,
        }
      })
      .filter(Boolean) as any[]

    return {
      id: campaign.id,
      title: campaign.name,
      media: allPointsMarkers, // 모든 좌표 기반 마커 사용
      categories: Array.from(new Set(transformedMedia.map((m) => m.category))),
    }
  }, [
    mediaList,
    deletedMediaIds,
    selectedCategory,
    campaign.id,
    campaign.name,
    campaign.allElements,
  ])

  // 캠페인 기능 설정
  const campaignFeatures: CampaignFeatures = {
    enableEdit: campaign.is_owner,
    enableInquiry: campaign.is_owner,
    enableAnalysis: !!campaign.ai_report, // AI 리포트가 있으면 AI 분석 섹션 표시
    enableComments: false,
    enableHistory: false,
    enableMap: true,
    enableMediaManagement: true, // 매체 섹션은 항상 표시
    enableExport: false,
    viewMode: 'detail',
    userRole: campaign.is_owner ? 'owner' : 'viewer',
    canEdit: campaign.is_owner,
    canDelete: campaign.is_owner,
    canInquire: campaign.is_owner,
    canComment: false,
    canExport: false,
  }

  if (isLoading) {
    return (
      <LoadingState message="캠페인 정보를 불러오는 중입니다..." fullScreen variant="primary" />
    )
  }

  // 상태 표시 컴포넌트
  const StatusBadge = () => {
    const getStatusColor = (status: typeof campaign.status) => {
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

    const getStatusText = (status: typeof campaign.status) => {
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
        className={`rounded-[100px] border px-3 py-1.5 text-[12px] font-normal tracking-[-0.35px] sm:px-4 sm:py-2.5 sm:text-[14px] ${getStatusColor(campaign.status)}`}
      >
        {getStatusText(campaign.status)}
      </span>
    )
  }

  // 필터링된 매체
  const filteredMedia = mediaList.filter((media) => {
    if (deletedMediaIds.has(media.id)) return false
    if (selectedCategory === 'all') return true
    return media.category === selectedCategory
  })

  // 옵션 변경 핸들러
  const handleOptionChange = (mediaId: string) => {
    const media = campaign.medias.find((m) => m.id === mediaId)
    if (media) {
      // 현재 선택된 옵션 ID들 추출 (변경된 옵션이 있으면 그것을 우선 사용)
      const changedOption = changedOptions[mediaId]
      const currentOptionIds = changedOption
        ? changedOption.optionIds
        : media.options?.map((opt) => opt.option_id) || []

      setOptionModalState({
        open: true,
        mediaId: mediaId,
        mediaName: media.name,
        campaignItemId: media.campaignItemId, // 실제 campaign_item_id 사용
        currentOptionIds, // 현재 선택된 옵션 ID들 추가
        mediaType: media.type, // 매체 타입 추가
        isPackage: media.isPackage || false, // 패키지 여부 추가
        periodType: media.periodType, // 기간 타입 추가
        periodValue: media.originPeriodValue || 1, // 매체 원래 최소 계약기간 사용
      })
    }
  }

  // 옵션 변경 확인
  const handleOptionConfirm = (optionIds: number[], selectedOptions: any[]) => {
    if (optionModalState?.mediaId) {
      // Store에 옵션 변경사항 저장
      setMediaOptions(optionModalState.mediaId, optionIds, selectedOptions)
      console.log('옵션 변경 저장:', {
        mediaId: optionModalState.mediaId,
        optionIds,
        selectedOptions,
      })
    }
    setOptionModalState(null)
  }

  // 지도 마커 클릭 시 팝업만 표시 (실제 이동은 팝업 클릭 시)
  const handleMediaSelect = (mediaId: string) => {
    // 복합 ID (media_id_index) 에서 원본 매체 ID 추출
    const originalMediaId = mediaId.includes('_') ? mediaId.split('_')[0] : mediaId
    console.log('마커 클릭:', mediaId, '→ 원본 매체 ID:', originalMediaId)
    // 마커 클릭 시에는 팝업만 표시됨
    // 실제 페이지 이동은 팝업 내부의 onClick 이벤트에서 처리
  }

  // 삭제 핸들러
  const handleDeleteMedia = async (mediaId: string) => {
    const media = campaign.medias.find((m) => m.id === mediaId)
    if (!media) return

    setDeletingMediaId(mediaId)
    deleteConfirmModal.open()
  }

  // 삭제 확인
  const confirmDeleteMedia = async () => {
    if (!deletingMediaId) return

    const media = campaign.medias.find((m) => m.id === deletingMediaId)
    if (!media) return

    try {
      // 삭제 애니메이션 시작 (짧게)
      const mediaCard = document.querySelector(
        `[data-media-id="${deletingMediaId}"]`
      ) as HTMLElement
      if (mediaCard) {
        mediaCard.setAttribute('data-deleting', 'true')
        mediaCard.style.opacity = '0'
        mediaCard.style.transform = 'scale(0.95)'
        mediaCard.style.transition = 'opacity 200ms ease, transform 200ms ease'
      }

      // API 호출로 실제 삭제
      await deleteMutation.mutateAsync({
        campaignId: parseInt(campaign.id),
        campaignItemId: media.campaignItemId,
      })

      deleteConfirmModal.close()
    } catch (error) {
      // Error 발생 시 애니메이션 롤백
      const mediaCard = document.querySelector(
        `[data-media-id="${deletingMediaId}"]`
      ) as HTMLElement
      if (mediaCard) {
        mediaCard.setAttribute('data-deleting', 'false')
        mediaCard.style.opacity = '1'
        mediaCard.style.transform = 'scale(1)'
      }
      // Error handled in mutation options
    }
  }

  return (
    <CampaignLayout mode="detail" features={campaignFeatures} className="mb-20">
      <CampaignLayout.Header title={campaignName || campaign.name} subtitle={<StatusBadge />} />

      <CampaignLayout.Content>
        {/* AI 분석 리포트 섹션 - AI 생성 캠페인인 경우만 표시 */}
        {campaign.ai_report && (
          <div>
            <AIAnalysisReport
              report={{
                id: campaign.id,
                campaignName: campaign.name,
                status: campaign.status,
                userPrompt: '', // AI 리포트는 문자열이므로 프롬프트 정보 없음
                conditions: {
                  region: [],
                  period: { startDate: '', endDate: '' },
                  budget: campaign.budget || 0,
                },
                aiAnalysis: {
                  summary: campaign.ai_report || '', // 문자열 그대로 사용
                  targetAnalysis: '',
                  recommendationReason: '',
                  expectedEffect: '',
                  createdAt: new Date().toISOString(),
                },
                recommendedMedia: [],
                totalAmount: campaign.budget || 0,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              }}
            />
          </div>
        )}

        <div className={`relative ${campaign.ai_report ? 'mt-6' : ''}`}>
          <div className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
            <MediaFilters
              filter={{ category: selectedCategory }}
              availableCategories={availableCategories}
              onFilterChange={(filter) => {
                if (filter.category) {
                  setSelectedCategory(filter.category as MediaCategory)
                } else {
                  setSelectedCategory('all')
                }
              }}
              showSearch={false}
              showPriceRange={false}
              className="w-full lg:flex-1"
            />
            {campaign.is_owner && (
              <MediaEditControls
                campaignMedias={campaign.medias.map((media) => ({
                  id: media.id,
                  campaignItemId: media.campaignItemId,
                }))}
              />
            )}
          </div>
        </div>

        <div
          className={`flex flex-col ${isMapExpanded ? '' : 'lg:flex-row xl:flex-row'} mt-4 gap-4 sm:mt-6 sm:gap-5 lg:gap-6 xl:gap-[30px] ${isMapExpanded ? 'h-[calc(100vh-250px)] sm:h-[calc(100vh-300px)] lg:h-[calc(100vh-350px)]' : ''}`}
        >
          {!isMapExpanded && (
            <div className="order-2 flex-1 lg:order-1 lg:h-[500px] lg:flex-[1] lg:overflow-y-auto xl:order-1 xl:h-[550px] xl:flex-[1]">
              <CampaignLayout.MediaSection title="">
                <div className="relative">
                  {filteredMedia.length === 0 ? (
                    <div className="flex justify-center py-12 text-gray-500">
                      <div className="flex flex-col items-center gap-10">
                        <div className="text-gray-500, pt-12 text-center">
                          선택된 카테고리에 해당하는 매체가 없습니다.
                        </div>
                        <Link
                          href="/media-search"
                          className="hover:text-primary text-gray-700 underline underline-offset-4 transition-colors duration-300"
                        >
                          <button className="cursor-pointer rounded-lg bg-gray-900 px-6 py-3 text-white transition-colors hover:bg-gray-800">
                            매체 찾기
                          </button>
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 transition-all duration-300 md:grid-cols-2 md:gap-5 xl:gap-6 2xl:grid-cols-3">
                      {filteredMedia.map((media) => {
                        const quantity = mediaQuantities[media.id] || media.periodValue || 1

                        // 변경된 옵션이 있는지 확인
                        const changedOption = changedOptions[media.id]

                        // MediaCard가 자체적으로 계산하도록 원본 가격만 전달
                        let displayPrice = media.price
                        let displayExposureInfo = media.exposureInfo

                        if (changedOption && changedOption.options.length > 0) {
                          // 옵션 변경된 경우: 옵션 총 가격 전달 (MediaCard가 계산)
                          displayPrice = changedOption.options.reduce(
                            (sum, opt) => sum + opt.price,
                            0
                          )

                          if (changedOption.options.length === 1) {
                            // 단일 옵션
                            const selectedOption = changedOption.options[0] as any
                            if (selectedOption.bus_stop?.name) {
                              displayExposureInfo = `${selectedOption.bus_stop.name}(${selectedOption.bus_stop.code}), ${selectedOption.transmission_second}초, 1일 ${selectedOption.transmission_per_day}회 노출`
                            } else {
                              displayExposureInfo = `${selectedOption.transmission_second}초, 1일 ${selectedOption.transmission_per_day}회 노출`
                            }
                          } else {
                            // 다중 옵션
                            const firstOption = changedOption.options[0] as any
                            if (firstOption.bus_stop?.name) {
                              displayExposureInfo = `${firstOption.bus_stop.name}(${firstOption.bus_stop.code}) 외 ${changedOption.options.length - 1}개`
                            } else {
                              displayExposureInfo = `옵션 ${changedOption.options.length}개 선택됨`
                            }
                          }
                        }

                        return (
                          <MediaCard
                            key={media.id}
                            variant="campaign-detail"
                            media={{
                              id: media.id,
                              name: media.name,
                              imageUrl: media.imageUrl,
                              price: displayPrice,
                              priceUnit: media.priceUnit,
                              exposureInfo: displayExposureInfo,
                              location: media.location,
                              category: media.category,
                              quantity,
                              periodType: media.periodType, // 기간 타입 추가
                              periodValue: media.periodValue, // 사용자 설정 계약기간
                              originPeriodValue: media.originPeriodValue, // 매체 원래 최소 계약기간
                              isPackage: media.isPackage,
                            }}
                            isEditMode={isEditMode}
                            canDelete={isEditMode && canDeleteMedia()}
                            onDelete={handleDeleteMedia}
                            showPrice={true}
                            showQuantity={isEditMode}
                            minQuantity={1}
                            maxQuantity={media.periodType === '주' ? 52 : 12}
                            onQuantityChange={updateMediaQuantity}
                            onOptionChange={handleOptionChange}
                            onClick={undefined}
                            onImageClick={(uri) => {
                              if (!isEditMode) {
                                const params = new URLSearchParams()
                                params.set('type', media.category)
                                // 버스정류장, 아파트 매체인 경우 isPackage 값에 따라 productType 설정
                                if (
                                  media.category === 'busStop' ||
                                  media.category === 'apartment'
                                ) {
                                  const isPackage = media.isPackage || false
                                  params.set('productType', isPackage ? 'package' : 'single')
                                }
                                window.open(
                                  `/media-detail/${media.id}?${params.toString()}`,
                                  '_blank'
                                )
                              }
                            }}
                          />
                        )
                      })}
                    </div>
                  )}
                </div>
              </CampaignLayout.MediaSection>
            </div>
          )}
          <div
            className={`${isMapExpanded ? 'h-full w-full' : 'order-1 lg:order-2 lg:flex-[1] xl:order-2 xl:flex-[1]'}`}
          >
            {isMapExpanded ? (
              // 지도 확장 시 MapSection 래퍼 없이 직접 렌더링
              <div className="relative h-full w-full">
                <CampaignMap
                  report={campaignMapData}
                  onMediaSelect={handleMediaSelect}
                  className="h-full"
                  expandable={true}
                />
              </div>
            ) : (
              // 일반 모드에서는 MapSection 래퍼 사용
              <CampaignLayout.MapSection title="">
                <div className="relative h-[300px] w-full sm:h-[400px] md:h-[450px] lg:h-[500px] xl:h-[550px]">
                  <CampaignMap
                    report={campaignMapData}
                    onMediaSelect={handleMediaSelect}
                    className="h-full"
                    expandable={true}
                  />
                </div>
              </CampaignLayout.MapSection>
            )}
          </div>
        </div>
      </CampaignLayout.Content>

      <CampaignLayout.Actions>
        <FloatingActionBar
          report={report!}
          isRegularCampaign={true}
          mediaData={mediaList}
          changedOptions={changedOptions}
          campaignBudget={campaign.budget}
        />
      </CampaignLayout.Actions>

      {/* 옵션 변경 모달 */}
      {optionModalState && (
        <ChangeOptionModal
          open={optionModalState.open}
          onClose={() => setOptionModalState(null)}
          campaignId={parseInt(campaign.id)}
          campaignItemId={optionModalState.campaignItemId}
          mediaName={optionModalState.mediaName}
          currentOptionIds={optionModalState.currentOptionIds}
          isBusStopSingle={optionModalState.mediaType === 'busStop' && !optionModalState.isPackage}
          periodType={optionModalState.periodType}
          periodValue={optionModalState.periodValue}
          onConfirm={handleOptionConfirm}
        />
      )}

      {/* 삭제 확인 모달 */}
      <ConfirmModal
        open={deleteConfirmModal.isOpen}
        onClose={deleteConfirmModal.close}
        onConfirm={confirmDeleteMedia}
        title="매체 삭제"
        message="정말로 이 매체를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다."
        confirmText="삭제"
        cancelText="취소"
        variant="danger"
        loading={deleteMutation.isPending}
      />
    </CampaignLayout>
  )
}
