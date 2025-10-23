'use client'

import { useV1MediasBillboardRetrieveQuery } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import type { Media } from '@/types/entities'

interface UseMediaDataResult {
  media: Media | null
  isLoading: boolean
  error: Error | null
}

/**
 * 전광판 광고 데이터를 가져오고 Media 타입으로 변환하는 훅
 *
 * @param mediaId - 전광판 광고 ID
 * @returns API 데이터를 Media 타입으로 변환한 결과, 로딩 상태, 에러
 */
export function useMediaData(mediaId: string): UseMediaDataResult {
  // API 호출
  const { data: apiData, isLoading, error } = useV1MediasBillboardRetrieveQuery({
    variables: { id: Number(mediaId) },
    options: {
      enabled: !!mediaId,
    }
  })

  // API 데이터가 없는 경우
  if (!apiData) {
    return {
      media: null,
      isLoading,
      error: error as Error | null
    }
  }

  // API 데이터를 Media 타입으로 변환
  const media: Media = {
    id: String(apiData.billboardad.media_id),
    name: apiData.billboardad.name,
    category: 'billboard' as const,
    location: {
      address: apiData.billboardad.address,
      lat: apiData.billboardad.lat || 0,
      lng: apiData.billboardad.lon || 0,
    },
    price: apiData.option[0]?.price || 0,
    priceUnit: 'month' as const,
    imageUrl: apiData.billboardad.image_url?.[0] || undefined,
    exposureInfo: `1일 ${apiData.option[0]?.transmission_per_day || 0}회`,
    availability: 'available' as const,
    specifications: {
      width: apiData.billboardad.width,
      height: apiData.billboardad.height,
    },
    // 추가 필드
    images: apiData.billboardad.image_url?.filter((url): url is string => url !== null && url !== '') || [],
    description: apiData.billboardad.description,
    deliveryOptions: apiData.option.map(opt => ({
      id: String(opt.option_id),
      name: `${opt.transmission_second}초`,
      description: `1일 ${opt.transmission_per_day}회`,
      price: opt.price,
      priceUnit: 'month' as const,
    })),
    mediaOptions: undefined, // 전광판은 지하철 옵션이 없음
    isBookmarked: apiData.is_bookmarked, // API에서 받은 북마크 상태
  }

  return {
    media,
    isLoading,
    error: error as Error | null
  }
}
