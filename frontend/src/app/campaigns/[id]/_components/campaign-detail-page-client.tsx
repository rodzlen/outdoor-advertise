'use client'

import { use } from 'react'
import { useV1CampaignsRetrieveQuery } from '@/generated/swagger/CampaignsDetail/CampaignsDetail.query'
import { CampaignDetailContent } from './campaign-detail-content'
import { LoadingState } from '@/components/ui/loading-state'
import { ErrorState } from '@/components/ui/error-state'
import type { MediaCategory } from '@/types/entities'
import type { CampaignDetailType } from '@/generated/swagger/@types/data-contracts'

interface CampaignDetailPageClientProps {
  params: Promise<{
    id: string
  }>
}

// 백엔드 status를 프론트엔드 status로 변환
const mapStatus = (backendStatus?: string): 'planning' | 'inquiring' | 'active' | 'completed' => {
  switch (backendStatus) {
    case '계획중':
      return 'planning'
    case '문의중':
      return 'inquiring'
    case '진행중':
      return 'active'
    case '종료':
      return 'completed'
    default:
      return 'planning'
  }
}

// 백엔드 media_category를 프론트엔드 MediaCategory로 변환
const mapMediaCategory = (category: string): MediaCategory => {
  switch (category) {
    case 'billboard':
      return 'billboard'
    case 'bus':
    case 'bus_pkg':
      return 'busStop'
    case 'elevator':
    case 'elevator_pkg':
      return 'apartment'
    default:
      return 'billboard'
  }
}

// 백엔드 응답을 컴포넌트 데이터 구조로 변환
const transformCampaignData = (data: CampaignDetailType) => {
  // elements 파싱 (JSON string → array)
  let elementsArray: Array<{ media_id: number; element_name: string; lat: string; lon: string }> = []
  try {
    if (typeof (data as any).elements === 'string') {
      elementsArray = JSON.parse((data as any).elements)
    } else if (Array.isArray((data as any).elements)) {
      elementsArray = (data as any).elements as any
    }
  } catch (error) {
    console.error('Failed to parse elements:', error)
  }

  // 모든 좌표를 개별 마커로 표시하기 위해 elements 배열 그대로 보존
  const allElements = elementsArray.map((element) => ({
    media_id: element.media_id,
    element_name: element.element_name,
    lat: parseFloat(String(element.lat)),
    lon: parseFloat(String(element.lon)),
  }))

  // media_id별 첫 번째 좌표 (기존 로직과의 호환성을 위해 유지)
  const mediaCoordinates = new Map<number, { lat: number; lon: number }>()
  elementsArray.forEach((element) => {
    if (!mediaCoordinates.has(element.media_id)) {
      mediaCoordinates.set(element.media_id, {
        lat: parseFloat(String(element.lat)),
        lon: parseFloat(String(element.lon)),
      })
    }
  })

  return {
    id: String(data.campaign_id),
    name: data.title,
    status: mapStatus(data.status),
    budget: data.budget,
    ai_report: data.ai_report || undefined, // AI 리포트 데이터 (없으면 undefined)
    is_owner: data.is_owner, // 소유자 여부 추가
    allElements, // 모든 요소 데이터 추가 (개별 매체 이름 포함)
    medias: data.medias.map((media) => {
      const coords = mediaCoordinates.get(media.media_id)
      return {
        id: String(media.media_id),
        campaignItemId: media.campaign_item_id,
        name: media.media_name,
        type: mapMediaCategory(media.media_category),
        imageUrl: media.image || undefined,
        exposureInfo: (() => {
          const options = media.options || []
          if (options.length === 0) {
            return media.transmission_per_day
              ? `1일 ${media.transmission_per_day}회 노출`
              : '노출 정보 없음'
          }

          if (options.length === 1) {
            // 단일 옵션
            const firstOption = options[0] as any
            if (firstOption.bus_stop?.name) {
              return `${firstOption.bus_stop.name}(${firstOption.bus_stop.code}), ${firstOption.transmission_second}초, 1일 ${firstOption.transmission_per_day}회 노출`
            } else {
              return `${firstOption.transmission_second}초, 1일 ${firstOption.transmission_per_day}회 노출`
            }
          } else {
            // 다중 옵션
            const firstOption = options[0] as any
            if (firstOption.bus_stop?.name) {
              return `${firstOption.bus_stop.name}(${firstOption.bus_stop.code}) 외 ${options.length - 1}개`
            } else {
              return `옵션 ${options.length}개 선택됨`
            }
          }
        })(),
        monthlyPrice: `${media.price.toLocaleString()}원`,
        periodType: media.period_type, // 기간 타입 정보 추가
        periodValue: media.period_value, // API의 period_value 필드 추가
        quantity: media.period_value || 1,
        originPeriodValue: (media as any).origin_period_value || 1, // 매체 원래 최소 계약기간 추가
        lat: coords?.lat,
        lng: coords?.lon,
        isPackage: media.is_package, // is_package 정보 추가
        options: media.options, // options 정보 추가
      }
    }),
  }
}

export function CampaignDetailPageClient({ params }: CampaignDetailPageClientProps) {
  const { id } = use(params)
  const campaignId = parseInt(id)

  // React Query로 캠페인 상세 데이터 fetch
  const { data, isLoading, error, refetch } = useV1CampaignsRetrieveQuery({
    variables: {
      campaignId,
    },
    options: {
      enabled: !isNaN(campaignId),
    },
  })

  // 로딩 상태
  if (isLoading) {
    return (
      <LoadingState message="캠페인 정보를 불러오는 중입니다..." fullScreen variant="primary" />
    )
  }

  // 에러 상태
  if (error) {
    return (
      <div className="min-h-screen bg-white">
        <ErrorState
          title="캠페인을 불러올 수 없습니다"
          message={error.message || '다시 시도해주세요.'}
          onRetry={() => refetch()}
          className="min-h-screen"
        />
      </div>
    )
  }

  // 데이터 없음
  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-gray-600">캠페인을 찾을 수 없습니다.</p>
      </div>
    )
  }

  // 데이터 변환
  const transformedCampaign = transformCampaignData(data)

  return (
    <div className="min-h-screen bg-white">
      <CampaignDetailContent campaign={transformedCampaign} />
    </div>
  )
}
