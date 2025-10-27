'use client'

import { useV1MediasBillboardRetrieveQuery } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import { useV1MediasElevatorRetrieveQuery } from '@/generated/swagger/MediaElevatorAd/MediaElevatorAd.query'
import type { Media, MediaCategory } from '@/types/entities'

interface UseMediaDataResult {
  media: Media | null
  isLoading: boolean
  error: Error | null
}

/**
 * 매체 상세 데이터를 가져오고 Media 타입으로 변환하는 훅
 * 카테고리에 따라 적절한 API를 호출합니다.
 *
 * @param mediaId - 매체 ID
 * @param category - 매체 카테고리 (billboard, apartment 등)
 * @returns API 데이터를 Media 타입으로 변환한 결과, 로딩 상태, 에러
 */
export function useMediaData(
  mediaId: string,
  category: MediaCategory = 'billboard'
): UseMediaDataResult {
  // 전광판 API 호출
  const {
    data: billboardData,
    isLoading: billboardLoading,
    error: billboardError,
  } = useV1MediasBillboardRetrieveQuery({
    variables: { mediaId: Number(mediaId) },
    options: {
      enabled: !!mediaId && category === 'billboard',
    },
  })

  // 엘리베이터 API 호출
  const {
    data: elevatorData,
    isLoading: elevatorLoading,
    error: elevatorError,
  } = useV1MediasElevatorRetrieveQuery({
    variables: { mediaId: Number(mediaId) },
    options: {
      enabled: !!mediaId && category === 'apartment',
    },
  })

  // 로딩 및 에러 상태 통합
  const isLoading = category === 'billboard' ? billboardLoading : elevatorLoading
  const error = category === 'billboard' ? billboardError : elevatorError

  // 전광판 데이터 변환
  if (category === 'billboard' && billboardData) {
    const media: Media = {
      id: String(billboardData.billboardad.media_id),
      name: billboardData.billboardad.name,
      category: 'billboard' as const,
      location: {
        address: billboardData.billboardad.address,
        lat: billboardData.billboardad.lat || 0,
        lng: billboardData.billboardad.lon || 0,
      },
      price: billboardData.option[0]?.price || 0,
      priceUnit: 'month' as const,
      imageUrl: billboardData.billboardad.image_url?.[0] || undefined,
      exposureInfo: `1일 ${billboardData.option[0]?.transmission_per_day || 0}회`,
      availability: 'available' as const,
      specifications: {
        width: billboardData.billboardad.width,
        height: billboardData.billboardad.height,
      },
      images:
        billboardData.billboardad.image_url?.filter(
          (url): url is string => url !== null && url !== ''
        ) || [],
      description: billboardData.billboardad.description,
      deliveryOptions: billboardData.option.map((opt) => ({
        id: String(opt.option_id),
        name: `${opt.transmission_second}초`,
        description: `1일 ${opt.transmission_per_day}회`,
        price: opt.price,
        priceUnit: 'month' as const,
      })),
      mediaOptions: undefined,
      isBookmarked: billboardData.is_bookmarked,
    }

    return { media, isLoading, error: error as Error | null }
  }

  // 엘리베이터 데이터 변환
  if (category === 'apartment' && elevatorData) {
    // 실제 백엔드 응답 구조: elevatorData는 { media_id, name, title, location, detail_data, option, is_bookmarked, is_package }
    // detail_data에 실제 엘리베이터 상세 정보가 들어있음
    const detailData = elevatorData as any // Swagger 타입이 잘못되어 임시로 any 사용
    const elevatorDetail = detailData.detail_data || {}

    const media: Media = {
      id: String(detailData.media_id),
      name: detailData.name,
      category: 'apartment' as const,
      location: {
        address: detailData.location?.city
          ? `${detailData.location.city} ${detailData.location.district || ''} ${detailData.location.town || ''}`.trim()
          : elevatorDetail.address || '',
        lat: elevatorDetail.lat || 0,
        lng: elevatorDetail.lon || 0,
        city: detailData.location?.city || undefined,
        district: detailData.location?.district || undefined,
        dong: detailData.location?.town || undefined,
      },
      price: detailData.option?.[0]?.price || 0,
      priceUnit: 'month' as const,
      imageUrl: elevatorDetail.image_url?.[0] || undefined,
      exposureInfo: `1일 ${detailData.option?.[0]?.transmission_per_day || 0}회`,
      availability: 'available' as const,
      specifications: {
        resolution:
          elevatorDetail.resolution_width && elevatorDetail.resolution_height
            ? `${elevatorDetail.resolution_width}x${elevatorDetail.resolution_height}`
            : undefined,
      },
      images:
        elevatorDetail.image_url?.filter((url: any): url is string => url !== null && url !== '') ||
        [],
      description: elevatorDetail.description || detailData.title || '',
      deliveryOptions: (detailData.option || []).map((opt: any) => ({
        id: String(opt.option_id),
        name: `${opt.transmission_second}초`,
        description: `1일 ${opt.transmission_per_day}회`,
        price: opt.price,
        priceUnit: 'month' as const,
      })),
      mediaOptions: undefined,
      isBookmarked: detailData.is_bookmarked || false,
    }

    return { media, isLoading, error: error as Error | null }
  }

  // 데이터가 없는 경우
  return {
    media: null,
    isLoading,
    error: error as Error | null,
  }
}
