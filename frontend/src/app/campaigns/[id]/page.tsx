'use client'

import { use } from 'react'
import { useV1CampaignsRetrieveQuery } from '@/generated/swagger/CampaignsDetail/CampaignsDetail.query'
import { CampaignDetailContent } from './_components/campaign-detail-content'
import { LoadingState } from '@/components/ui/loading-state'
import { ErrorState } from '@/components/ui/error-state'
import type { MediaCategory } from '@/types/entities'
import type { CampaignDetailType } from '@/generated/swagger/@types/data-contracts'

interface PageProps {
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
  // points 파싱 (JSON string → array)
  let pointsArray: Array<{ media_id: number; lat: string; lon: string }> = []
  try {
    if (typeof data.points === 'string') {
      pointsArray = JSON.parse(data.points)
    } else if (Array.isArray(data.points)) {
      pointsArray = data.points as any
    }
  } catch (error) {
    console.error('Failed to parse points:', error)
  }

  // media_id별 좌표 매핑 (첫 번째 좌표만 사용)
  const mediaCoordinates = new Map<number, { lat: number; lon: number }>()
  pointsArray.forEach((point) => {
    if (!mediaCoordinates.has(point.media_id)) {
      mediaCoordinates.set(point.media_id, {
        lat: parseFloat(point.lat),
        lon: parseFloat(point.lon),
      })
    }
  })

  return {
    id: String(data.campaign_id),
    name: data.title,
    status: mapStatus(data.status),
    budget: data.budget,
    ai_report: data.ai_report || undefined, // AI 리포트 데이터 (없으면 undefined)
    medias: data.medias.map((media) => {
      const coords = mediaCoordinates.get(media.media_id)
      console.log('🔍 [DEBUG] Campaign media data:', {
        media_id: media.media_id,
        uri: media.uri,
        media_name: media.media_name,
        media_category: media.media_category
      })
      return {
        id: String(media.media_id),
        uri: media.uri,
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
        quantity: media.period_value || 1,
        lat: coords?.lat,
        lng: coords?.lon,
        isPackage: media.is_package, // is_package 정보 추가
        options: media.options, // options 정보 추가
      }
    }),
  }
}

export default function CampaignDetailPage({ params }: PageProps) {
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
